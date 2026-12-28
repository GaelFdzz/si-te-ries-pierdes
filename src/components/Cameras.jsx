import { useEffect, useRef } from 'react'
import { gsap, isCalm, useGSAP } from '../lib/motion.js'
import Detector from './Detector.jsx'
import Face from './Face.jsx'
import { Lives } from './Game.jsx'
import Icon from './Icon.jsx'
import PopIn from './PopIn.jsx'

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

/** `notice` es el aviso a la vista; si es una falta, señala a quien la cometió. */
export default function Cameras({ players, myId, streams, camera, inGame, lives, notice, detector }) {
  const ref = useRef(null)
  const caught = notice?.playerId ?? null

  useGSAP(() => {
    if (!caught || isCalm()) return
    gsap.fromTo('.caught .camera', { x: -12, rotation: -2 },
      { x: 0, rotation: 0, duration: 0.9, ease: 'elastic.out(1.2, 0.22)', clearProps: 'transform' })
  }, { dependencies: [caught, notice?.id], scope: ref })

  return (
    <section ref={ref}>
      <h2>Jugadores</h2>
      <ul className="players">
        {players.map((player) => {
          const own = player.id === myId
          const stream = own ? camera.stream : streams[player.id]
          const isCaught = player.id === caught
          const isOut = inGame && player.lives === 0
          const mood = isCaught ? 'laughing' : player.ready ? 'serious' : 'waiting'
          return (
            <PopIn key={player.id} className={`${isCaught ? 'caught' : ''} ${isOut ? 'out' : ''}`}>
              <div className="camera">
                {stream
                  ? <Video stream={stream} own={own} />
                  : <Face mood={mood} />}
              </div>
              <span className="player-name">{player.name}{own && ' (tú)'}
                {player.isHost && (
                  <span title="Anfitrión"><Icon name="crown" /><span className="sr-only">, anfitrión</span></span>
                )}
              </span>
              {inGame && player.lives !== null && <Lives count={player.lives} total={lives} />}
              <span className="player-status">{statusOf(player, inGame)}</span>
            </PopIn>
          )
        })}
      </ul>
      <div className="camera-controls">
        {camera.stream ? (
          <button className="button" onClick={camera.toggleMute}>
            <Icon name={camera.muted ? 'mic-off' : 'mic'} />
            {camera.muted ? 'Activar micrófono' : 'Silenciar micrófono'}
          </button>
        ) : (
          <button className="button" onClick={camera.turnOn} disabled={camera.asking}>
            <Icon name="camera" />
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
