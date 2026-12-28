import { useEffect, useRef } from 'react'
import Detector from './Detector.jsx'
import Face from './Face.jsx'
import { Lives } from './Game.jsx'

function Video({ stream, own }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current.srcObject = stream
  }, [stream])
  // La propia va sin sonido (para no oírse) y en espejo.
  return <video ref={ref} className={own ? 'mirror' : ''} autoPlay playsInline muted={own} />
}

function statusOf(player, inGame) {
  if (inGame && player.lives === null) return 'Mirando'
  if (inGame && player.lives === 0) return 'Fuera de la partida'
  if (inGame) return player.detecting ? null : 'Sin detector'
  if (!player.ready) return 'Falta que esté listo'
  return player.detecting ? 'Listo para jugar' : 'Falta calibrar'
}

/** `caught` es el id de quien acaba de cometer una falta. */
export default function Cameras({ players, myId, streams, camera, inGame, caught, detector }) {
  return (
    <section>
      <h2>Jugadores</h2>
      <ul className="players">
        {players.map((player) => {
          const own = player.id === myId
          const stream = own ? camera.stream : streams[player.id]
          const isCaught = player.id === caught
          const isOut = inGame && player.lives === 0
          const mood = isCaught ? 'laughing' : player.ready ? 'serious' : 'waiting'
          return (
            <li key={player.id} className={`${isCaught ? 'caught' : ''} ${isOut ? 'out' : ''}`}>
              <div className="camera">
                {stream
                  ? <Video stream={stream} own={own} />
                  : <Face mood={mood} />}
              </div>
              <span className="player-name">{player.name}{own && ' (tú)'}</span>
              {inGame && player.lives !== null && <Lives count={player.lives} />}
              <span className="player-status">
                {[player.isHost && !inGame && 'Anfitrión', statusOf(player, inGame)]
                  .filter(Boolean).join('. ')}
              </span>
            </li>
          )
        })}
      </ul>
      <div className="camera-controls">
        {camera.stream ? (
          <button className="button" onClick={camera.toggleMute}>
            {camera.muted ? 'Activar micrófono' : 'Silenciar micrófono'}
          </button>
        ) : (
          <button className="button" onClick={camera.turnOn} disabled={camera.asking}>
            {camera.asking ? 'Esperando tu permiso…' : 'Activar cámara y micrófono'}
          </button>
        )}
        {camera.stream && camera.muted && <p>Nadie te oye.</p>}
        <p className="form-message" role="status">{camera.problem}</p>
        {camera.stream && <Detector stream={camera.stream} {...detector} />}
      </div>
    </section>
  )
}
