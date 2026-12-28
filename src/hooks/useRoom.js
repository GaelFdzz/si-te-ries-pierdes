import { useCallback, useEffect, useRef, useState } from 'react'
import { Peer } from 'peerjs'
import { createCode, peerIdFor } from '../lib/code.js'
import * as games from '../lib/game.js'
import { isHostMessage, isPlayerMessage } from '../lib/messages.js'
import * as rooms from '../lib/room.js'
import * as roulette from '../lib/roulette.js'
import { BROADCAST_MS } from '../lib/sync.js'
import { isUnplayable } from '../lib/youtube.js'
import { createInbox } from './useCalls.js'

const CONNECT_TIMEOUT_MS = 15000
// Al cerrar una pestaña de golpe, WebRTC puede no avisar; el silencio lo delata.
const SILENCE_MS = 15000
const RECONNECT_MS = 3000

const HOME = { phase: 'home', code: '', isHost: false, myId: null, peer: null, inbox: null, error: null }
const OFFLINE = 'No se pudo conectar. Revisa tu internet e inténtalo de nuevo.'

/**
 * Conexión de la sala. El anfitrión guarda el estado y lo reparte;
 * los demás le piden cambios y muestran lo que él envía.
 */
export function useRoom() {
  const [view, setView] = useState(HOME)
  const [room, setRoom] = useState(rooms.emptyRoom)
  const [playback, setPlayback] = useState(null)
  const session = useRef(null)
  const clock = useRef(null)

  const close = useCallback((error = null) => {
    const old = session.current
    session.current = null
    if (old) {
      clearInterval(old.interval)
      clearTimeout(old.timeout)
      old.peer?.destroy()
    }
    setView({ ...HOME, error })
    setRoom(rooms.emptyRoom)
    setPlayback(null)
  }, [])

  useEffect(() => {
    // Avisa a los demás enseguida al cerrar la pestaña.
    const onHide = () => session.current?.peer?.destroy()
    window.addEventListener('pagehide', onHide)
    return () => window.removeEventListener('pagehide', onHide)
  }, [])

  // Sin el servidor de señalización la sala sigue, pero nadie nuevo podría entrar
  // ni recibir cámaras.
  const keepSignaling = (mine) => {
    const { peer } = mine
    peer.on('disconnected', () => {
      setTimeout(() => {
        const inRoom = session.current === mine && mine.interval
        if (inRoom && peer.disconnected && !peer.destroyed) peer.reconnect()
      }, RECONNECT_MS)
    })
  }

  // ---- Anfitrión ----

  const broadcast = useCallback((message) => {
    for (const conn of session.current.conns.values()) if (conn.open) conn.send(message)
  }, [])

  const stateMessage = () => {
    // El video va aparte, en `playback`.
    const { current: _, status: __, ...shared } = session.current.room
    return { type: 'state', ...shared }
  }

  const playbackMessage = () => {
    const { current, status } = session.current.room
    const reading = clock.current?.()
    const time = current && reading?.itemId === current.id ? reading.time : 0
    return { type: 'playback', item: current, status, time }
  }

  const change = useCallback((update) => {
    const current = session.current
    if (!current?.isHost) return
    const before = current.room
    const after = update(before)
    if (after === before) return
    current.room = after
    setRoom(after)
    broadcast(stateMessage())
    if (after.current !== before.current || after.status !== before.status) {
      broadcast(playbackMessage())
    }
  }, [broadcast])

  // Cambios que pide un jugador, incluido el propio anfitrión.
  const applyRequest = useCallback((id, message) => {
    const { type } = message
    if (type === 'ready') change((r) => rooms.setReady(r, id))
    if (type === 'detector') change((r) => games.setDetecting(r, id, message.on))
    if (type === 'laughed') change((r) => games.fault(r, id, message.reason, Date.now()))
    if (type === 'add_challenge') {
      change((r) =>
        roulette.addChallenge(r, { id: crypto.randomUUID(), text: message.text, playerId: id }))
    }
    if (type === 'spin') change((r) => roulette.spinWheel(r, message.spinId, id))
    if (type === 'add_video') {
      change((r) =>
        rooms.addVideo(r, { id: crypto.randomUUID(), videoId: message.videoId, playerId: id }))
    }
  }, [change])

  const acceptPlayer = (conn) => {
    const id = conn.peer
    const drop = () => {
      if (session.current?.conns.get(id) !== conn) return
      session.current.conns.delete(id)
      change((r) => games.leaveGame(r, id))
    }
    conn.on('data', (message) => {
      const current = session.current
      if (!current || !isPlayerMessage(message)) return
      conn.lastHeard = Date.now()
      if (message.type === 'join') {
        current.conns.set(id, conn)
        change((r) => rooms.addPlayer(r, { id, name: message.name }))
        conn.send(playbackMessage())
        return
      }
      if (current.conns.get(id) !== conn) return
      applyRequest(id, message)
      if (message.type === 'video_error' && isUnplayable(message.code)) {
        const name = current.room.players.find((p) => p.id === id)?.name
        change((r) => rooms.skipFailed(r, message.itemId, name))
      }
    })
    conn.on('close', drop)
    conn.on('error', drop)
  }

  const createRoom = (name, settings) => {
    close()
    const code = createCode()
    const peer = new Peer(peerIdFor(code))
    const inbox = createInbox(peer)
    const mine = { peer, isHost: true, conns: new Map(), room: { ...rooms.emptyRoom, settings } }
    const isActive = () => session.current === mine
    session.current = mine
    setView({ ...HOME, phase: 'connecting', code, isHost: true })
    mine.timeout = setTimeout(() => isActive() && close(OFFLINE), CONNECT_TIMEOUT_MS)

    peer.on('open', (id) => {
      if (!isActive() || mine.interval) return // también se emite al reconectar
      clearTimeout(mine.timeout)
      change((r) => rooms.addPlayer(r, { id, name, isHost: true }))
      mine.interval = setInterval(() => {
        broadcast(playbackMessage())
        for (const conn of [...mine.conns.values()]) {
          if (Date.now() - conn.lastHeard > SILENCE_MS) conn.close() // dispara `drop`
        }
      }, BROADCAST_MS)
      setView({ phase: 'room', code, isHost: true, myId: id, peer, inbox, error: null })
    })
    peer.on('connection', (conn) => isActive() && acceptPlayer(conn))
    keepSignaling(mine)
    peer.on('error', (error) => {
      if (!isActive() || mine.interval) return
      if (error.type === 'unavailable-id') createRoom(name, settings)
      else close(OFFLINE)
    })
  }

  // ---- Jugador ----

  const joinRoom = (name, code) => {
    close()
    const peer = new Peer()
    const inbox = createInbox(peer)
    const mine = { peer, isHost: false, conn: null, lastHeard: 0 }
    const isActive = () => session.current === mine
    session.current = mine
    setView({ ...HOME, phase: 'connecting', code })
    mine.timeout = setTimeout(() => {
      if (isActive()) {
        close('La sala no respondió. Puede que tu red bloquee la conexión; prueba con otra.')
      }
    }, CONNECT_TIMEOUT_MS)

    peer.on('open', (myId) => {
      if (!isActive() || mine.conn) return
      const conn = peer.connect(peerIdFor(code), { reliable: true })
      mine.conn = conn
      conn.on('open', () => conn.send({ type: 'join', name }))
      conn.on('data', (message) => {
        if (!isActive() || !isHostMessage(message)) return
        mine.lastHeard = Date.now()
        if (message.type === 'playback') {
          setPlayback({ ...message, receivedAt: performance.now() })
          return
        }
        setRoom({ ...rooms.emptyRoom, ...message })
        if (mine.interval) return
        clearTimeout(mine.timeout)
        setView({ phase: 'room', code, isHost: false, myId, peer, inbox, error: null })
        mine.interval = setInterval(() => {
          if (Date.now() - mine.lastHeard > SILENCE_MS) {
            close('Se perdió la conexión con el anfitrión.')
          } else if (conn.open) conn.send({ type: 'ping' })
        }, BROADCAST_MS)
      })
      conn.on('close', () => isActive() && close('El anfitrión cerró la sala.'))
    })
    keepSignaling(mine)
    peer.on('error', (error) => {
      if (!isActive() || mine.interval) return
      close(error.type === 'peer-unavailable' ? `No hay ninguna sala con el código ${code}.` : OFFLINE)
    })
  }

  // ---- Acciones de la sala ----

  const request = useCallback((message) => {
    const current = session.current
    if (current?.isHost) applyRequest(current.peer.id, message)
    else if (current?.conn?.open) current.conn.send(message)
  }, [applyRequest])

  const setDetecting = useCallback((on) => request({ type: 'detector', on }), [request])
  const reportFault = useCallback((reason) => request({ type: 'laughed', reason }), [request])

  const reportError = useCallback((itemId, code) => {
    if (session.current?.isHost) change((r) => rooms.skipFailed(r, itemId))
    else request({ type: 'video_error', itemId, code })
  }, [change, request])

  const setStatus = useCallback(
    (status) => change((r) => (r.status === status ? r : { ...r, status })),
    [change],
  )
  const next = useCallback(() => change(rooms.nextVideo), [change])
  const setClock = useCallback((read) => { clock.current = read }, [])

  return {
    ...view,
    room,
    playback,
    item: view.isHost ? room.current : (playback?.item ?? null),
    createRoom,
    joinRoom,
    leave: () => close(),
    ready: () => request({ type: 'ready' }),
    addVideo: (videoId) => request({ type: 'add_video', videoId }),
    removeVideo: (id) => change((r) => rooms.removeVideo(r, id)),
    next,
    setStatus,
    setClock,
    reportError,
    setDetecting,
    reportFault,
    addChallenge: (text) => request({ type: 'add_challenge', text }),
    removeChallenge: (id) => change((r) => roulette.removeChallenge(r, id)),
    spin: (spinId) => request({ type: 'spin', spinId }),
    finishSpin: (spinId, done) => change((r) => roulette.finishSpin(r, spinId, done)),
    changeSettings: (settings) => change((r) => roulette.changeSettings(r, settings)),
    startGame: () => change(games.startGame),
    cancelGame: () => change(games.cancelGame),
  }
}
