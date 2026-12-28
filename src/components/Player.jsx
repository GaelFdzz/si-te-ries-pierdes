import { useEffect, useRef, useState } from 'react'
import { useYouTube } from '../hooks/useYouTube.js'
import { hostTime, SEEK_COOLDOWN_MS, shouldSeek } from '../lib/sync.js'

// Estados de la YouTube IFrame Player API.
const ENDED = 0
const PLAYING = 1
const PAUSED = 2
const BUFFERING = 3
const CUED = 5

function Frame({ youtube, onPlayer, children }) {
  const { player } = youtube
  useEffect(() => {
    onPlayer(player)
    return () => onPlayer(null)
  }, [player, onPlayer])

  return (
    <>
      <div className="screen" ref={youtube.mountRef} />
      {youtube.failed && (
        <p className="hint" role="alert">
          No cargó el reproductor de YouTube. Revisa tu internet y recarga la página.
        </p>
      )}
      {children}
    </>
  )
}

/**
 * El reproductor del anfitrión manda: lo que pase aquí se avisa a todos.
 * Con `held` se queda en pausa, mientras alguien cumple un reto.
 */
export function HostPlayer({ item, held, onStatus, onEnded, onError, setClock, onPlayer }) {
  const loaded = useRef(null)
  const started = useRef(false)
  const nudged = useRef(false)
  const wasHeld = useRef(false)

  const youtube = useYouTube({
    onState: (state) => {
      if (state === PLAYING) {
        started.current = true
        if (held) return player.pauseVideo()
        onStatus('playing')
      }
      // Tras un video con error, YouTube a veces prepara el siguiente sin empezarlo.
      // Se insiste una sola vez, por si el navegador bloquea la reproducción.
      if (state === CUED && loaded.current && !started.current && !nudged.current) {
        nudged.current = true
        player.playVideo()
      }
      // Antes de empezar pueden llegar avisos del video anterior.
      if (!started.current) return
      if (state === PAUSED) onStatus('paused')
      if (state === ENDED) {
        started.current = false
        onEnded()
      }
    },
    onError: (code) => loaded.current && onError(loaded.current, code),
  })
  const { player } = youtube

  useEffect(() => {
    if (!player) return
    started.current = false
    nudged.current = false
    loaded.current = item?.id ?? null
    if (item) player.loadVideoById(item.videoId)
    else player.stopVideo()
  }, [player, item])

  useEffect(() => {
    if (!player || held === wasHeld.current) return
    wasHeld.current = held
    if (!loaded.current) return
    if (held) player.pauseVideo()
    else player.playVideo()
  }, [player, held])

  useEffect(() => {
    if (!player) return
    setClock(() => ({ itemId: loaded.current, time: player.getCurrentTime() || 0 }))
    return () => setClock(null)
  }, [player, setClock])

  return <Frame youtube={youtube} onPlayer={onPlayer} />
}

/** El reproductor de un jugador sigue al anfitrión. */
export function GuestPlayer({ playback, onError, onPlayer }) {
  const loaded = useRef(null)
  const lastSeekAt = useRef(0)
  const [blocked, setBlocked] = useState(false)

  const youtube = useYouTube({
    onState: (state) => state === PLAYING && setBlocked(false),
    onError: (code) => loaded.current && onError(loaded.current, code),
    onBlocked: () => setBlocked(true),
  })
  const { player } = youtube

  useEffect(() => {
    if (!player || !playback) return
    const { item, status } = playback
    const now = performance.now()
    const target = hostTime(playback, now)

    if (!item) {
      if (loaded.current) player.stopVideo()
      loaded.current = null
      return
    }
    if (loaded.current !== item.id) {
      loaded.current = item.id
      lastSeekAt.current = now
      const video = { videoId: item.videoId, startSeconds: target }
      if (status === 'playing') player.loadVideoById(video)
      else player.cueVideoById(video)
      return
    }

    const state = player.getPlayerState()
    if (status === 'playing' && ![PLAYING, BUFFERING, ENDED].includes(state)) player.playVideo()
    if (status === 'paused' && [PLAYING, BUFFERING].includes(state)) player.pauseVideo()

    // En otros estados, saltar haría que el video empezara solo.
    if (state !== PLAYING && state !== PAUSED) return
    const current = player.getCurrentTime()
    // En pausa no hay nada que cargar en cadena, así que se corrige de inmediato.
    const last = status === 'paused' ? now - SEEK_COOLDOWN_MS : lastSeekAt.current
    if (shouldSeek({ target, current, now, lastSeekAt: last })) {
      lastSeekAt.current = now
      player.seekTo(target, true)
    }
  }, [player, playback])

  return (
    <Frame youtube={youtube} onPlayer={onPlayer}>
      {blocked && (
        <div className="hint" role="alert">
          <p>Tu navegador detuvo el video.</p>
          <button className="button" onClick={() => player.playVideo()}>Activar video</button>
        </div>
      )}
    </Frame>
  )
}
