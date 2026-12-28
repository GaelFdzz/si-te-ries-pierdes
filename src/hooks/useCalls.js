import { useEffect, useRef, useState } from 'react'

const RETRY_MS = 3000

/**
 * Guarda las llamadas que llegan desde que existe la conexión, porque pueden
 * adelantarse al aviso de que ese jugador entró.
 */
export function createInbox(peer) {
  const inbox = { calls: [], notify: null }
  peer.on('call', (call) => {
    inbox.calls.push(call)
    inbox.notify?.()
  })
  return inbox
}

/**
 * Cámaras de los demás, por id de jugador. Cada quien llama a todos con su
 * cámara y contesta sin enviar nada: así cada uno la enciende cuando quiera.
 */
export function useCalls({ peer, inbox, myId, players, stream }) {
  const [streams, setStreams] = useState({})
  const [attempt, setAttempt] = useState(0)
  const outgoing = useRef(new Map())
  const incoming = useRef(new Map())

  useEffect(() => {
    const again = () => setAttempt((n) => n + 1)
    const others = new Set(players.map((p) => p.id).filter((id) => id !== myId))
    const calls = outgoing.current
    let timer = null
    inbox.notify = again

    const forget = (id) => {
      incoming.current.delete(id)
      setStreams(({ [id]: _, ...rest }) => rest)
    }

    for (const [id, call] of calls) {
      if (others.has(id) && call.localStream === stream) continue
      calls.delete(id)
      call.close()
    }
    for (const [id, call] of incoming.current) {
      if (others.has(id)) continue
      forget(id)
      call.close()
    }

    for (const id of stream ? others : []) {
      if (calls.has(id)) continue
      // Sin servidor de señalización no se puede llamar; se reintenta luego.
      const call = peer.disconnected ? null : peer.call(id, stream)
      if (!call) {
        timer = setTimeout(again, RETRY_MS)
        continue
      }
      calls.set(id, call)
      call.on('error', () => call.close())
      call.on('close', () => {
        if (calls.get(id) !== call) return
        calls.delete(id)
        setTimeout(again, RETRY_MS)
      })
    }

    // Solo se contesta a quien está en la sala; el resto espera.
    const waiting = inbox.calls
    inbox.calls = waiting.filter((call) => !others.has(call.peer))
    for (const call of waiting) {
      const id = call.peer
      if (!others.has(id)) continue
      const previous = incoming.current.get(id)
      incoming.current.set(id, call)
      previous?.close()
      call.on('stream', (remote) => {
        if (incoming.current.get(id) === call) setStreams((all) => ({ ...all, [id]: remote }))
      })
      call.on('error', () => call.close())
      call.on('close', () => incoming.current.get(id) === call && forget(id))
      call.answer()
    }

    return () => {
      inbox.notify = null
      clearTimeout(timer)
    }
  }, [peer, inbox, myId, players, stream, attempt])

  return streams
}
