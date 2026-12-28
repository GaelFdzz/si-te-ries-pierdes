import { useEffect, useRef } from 'react'
import Detector from './Detector.jsx'
import Face from './Face.jsx'

function Video({ stream, own }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current.srcObject = stream
  }, [stream])
  // La propia va sin sonido (para no oírse) y en espejo.
  return <video ref={ref} className={own ? 'mirror' : ''} autoPlay playsInline muted={own} />
}

function statusOf(player) {
  if (player.isHost) return 'Anfitrión'
  return player.ready ? 'Listo' : 'Falta que esté listo'
}

export default function Cameras({ players, myId, streams, camera }) {
  return (
    <section>
      <h2>Jugadores</h2>
      <ul className="players">
        {players.map((player) => {
          const own = player.id === myId
          const stream = own ? camera.stream : streams[player.id]
          return (
            <li key={player.id}>
              <div className="camera">
                {stream
                  ? <Video stream={stream} own={own} />
                  : <Face mood={player.ready ? 'serious' : 'waiting'} />}
              </div>
              <span className="player-name">{player.name}{own && ' (tú)'}</span>
              <span className="player-status">{statusOf(player)}</span>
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
        {camera.stream && <Detector stream={camera.stream} />}
      </div>
    </section>
  )
}
