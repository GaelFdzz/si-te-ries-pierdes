import { useEffect, useRef, useState } from 'react'
import { useVolume } from '../hooks/useVolume.js'
import { formatTime } from '../lib/time.js'
import Icon from './Icon.jsx'

const READ_MS = 250
const SEEK_WAIT_MS = 200 // para no saltar en cada paso al arrastrar
const SETTLE_MS = 700 // lo que tarda el reproductor en decir el tiempo nuevo
const ACTIVE = [1, 3] // reproduciendo o cargando
const IDLE = { time: 0, duration: 0, playing: false }

/** Lee el reproductor varias veces por segundo: YouTube no avisa del avance. */
function useReading(player, active) {
  const [reading, setReading] = useState(IDLE)
  useEffect(() => {
    if (!player || !active) return setReading(IDLE)
    const read = () => setReading({
      time: player.getCurrentTime() || 0,
      duration: player.getDuration() || 0,
      playing: ACTIVE.includes(player.getPlayerState()),
    })
    read()
    const timer = setInterval(read, READ_MS)
    return () => clearInterval(timer)
  }, [player, active])
  return reading
}

const fill = (value, max) => ({ '--fill': `${max > 0 ? Math.min(100, (value / max) * 100) : 0}%` })

/**
 * Controles propios bajo el video. Pausar y adelantar son del anfitrión y valen
 * para todos; el volumen y la pantalla completa son de cada quien.
 */
export default function Controls({ player, itemId, isHost, held, cinema }) {
  const { time, duration, playing } = useReading(player, itemId)
  const volume = useVolume(player)
  const [target, setTarget] = useState(null)
  const timers = useRef([])
  const locked = held || duration === 0
  const shown = target ?? time

  const cancel = () => timers.current.forEach(clearTimeout)
  useEffect(() => {
    setTarget(null)
    return cancel
  }, [itemId])

  const seek = (seconds) => {
    cancel()
    setTarget(seconds)
    timers.current = [
      setTimeout(() => player.seekTo(seconds, true), SEEK_WAIT_MS),
      setTimeout(() => setTarget(null), SEEK_WAIT_MS + SETTLE_MS),
    ]
  }

  const label = `${formatTime(shown)} de ${formatTime(duration)}`

  return (
    <div className="player-controls">
      {isHost && (
        <button className="icon-button" disabled={locked} aria-label={playing ? 'Pausar para todos' : 'Reproducir para todos'}
          onClick={() => (playing ? player.pauseVideo() : player.playVideo())}>
          <Icon name={playing ? 'pause' : 'play'} />
        </button>
      )}
      <span className="time">{formatTime(shown)}</span>
      {isHost ? (
        <input type="range" className="range timeline" aria-label="Avance del video" aria-valuetext={label}
          min="0" max={Math.max(1, Math.floor(duration))} step="1" value={Math.floor(shown)} disabled={locked}
          style={fill(shown, duration)} onChange={(event) => seek(Number(event.target.value))} />
      ) : (
        <div className="range" role="img" aria-label={`Avance: ${label}`} style={fill(shown, duration)} />
      )}
      <span className="time">{formatTime(duration)}</span>
      <button className="icon-button" onClick={volume.toggle}
        aria-label={volume.silent ? 'Activar el sonido del video' : 'Silenciar el video'}>
        <Icon name={volume.silent ? 'sound-off' : 'sound'} />
      </button>
      <input type="range" className="range volume" aria-label="Volumen del video" min="0" max="100" step="5"
        value={volume.level} style={fill(volume.level, 100)}
        onChange={(event) => volume.change(Number(event.target.value))} />
      <button className="icon-button" onClick={cinema.toggle}
        aria-label={cinema.on ? 'Salir de pantalla completa' : 'Pantalla completa con las caras'}>
        <Icon name={cinema.on ? 'shrink' : 'expand'} />
      </button>
    </div>
  )
}
