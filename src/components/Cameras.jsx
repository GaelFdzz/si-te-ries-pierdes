import { useEffect, useRef } from 'react'
import { gsap, isCalm, useGSAP } from '../lib/motion.js'
import Face from './Face.jsx'
import { Lives } from './Game.jsx'
import Icon from './Icon.jsx'
import PopIn from './PopIn.jsx'

export function Video({ stream, own }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current.srcObject = stream
  }, [stream])
  // La propia va sin sonido (para no oírse) y en espejo.
  return <video ref={ref} className={own ? 'mirror' : ''} autoPlay playsInline muted={own} />
}

function statusOf(player, inGame) {
  if (inGame && player.lives === null) return 'Mirando'
  if (inGame && player.lives === 0) return 'Fuera'
  if (inGame) return player.detecting ? null : 'Sin detector'
  if (!player.ready) return 'Aún no está listo'
  return player.detecting ? 'Listo para jugar' : 'Falta calibrar'
}

/**
 * La primera fila: las caras de todos, justo bajo la pantalla.
 * `notice` es el aviso a la vista; si es una falta, señala a quien la cometió.
 */
export default function Cameras({ players, myId, streams, ownStream, inGame, lives, notice }) {
  const ref = useRef(null)
  const caught = notice?.playerId ?? null

  useGSAP(() => {
    if (!caught || isCalm()) return
    gsap.fromTo('.caught .camera', { x: -12, rotation: -2 },
      { x: 0, rotation: 0, duration: 0.9, ease: 'elastic.out(1.2, 0.22)', clearProps: 'transform' })
  }, { dependencies: [caught, notice?.id], scope: ref })

  return (
    <section ref={ref} className="seats" aria-label="Jugadores">
      <ul className="players">
        {players.map((player) => {
          const own = player.id === myId
          const stream = own ? ownStream : streams[player.id]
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
              <span className="player-name">
                <span title={player.name}>{player.name}{own && ' (tú)'}</span>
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
    </section>
  )
}
