import { useRef, useState } from 'react'
import { canPlay, isAlive, MIN_PLAYERS, pendingToPlay } from '../lib/game.js'
import { gsap, isCalm, useGSAP } from '../lib/motion.js'
import Face from './Face.jsx'
import Icon from './Icon.jsx'

export function Lives({ count, total }) {
  const ref = useRef(null)
  const before = useRef(count)

  // La vida perdida se ríe, salta y se apaga.
  useGSAP(() => {
    const lost = count < before.current
    before.current = count
    if (!lost || isCalm()) return
    gsap.timeline()
      .fromTo(ref.current.children[count], { opacity: 1, scale: 1, y: 0 },
        { scale: 1.9, y: -10, duration: 0.3, ease: 'back.out(3)' })
      .to(ref.current.children[count],
        { scale: 1, y: 0, opacity: 0.25, duration: 0.45, ease: 'bounce.out', clearProps: 'all' }, '+=0.35')
  }, [count])

  return (
    <span ref={ref} className="lives" role="img" aria-label={`${count} de ${total} vidas`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i < count ? '' : 'life-lost'}><Face mood={i < count ? 'serious' : 'laughing'} /></span>
      ))}
    </span>
  )
}

/** El último serio por fin puede reírse. */
function Result({ winner, detail, children }) {
  const ref = useRef(null)
  const [mood, setMood] = useState('serious')

  useGSAP(() => {
    if (!isCalm()) {
      gsap.from(ref.current, { scale: 0.9, y: 30, duration: 0.6, ease: 'back.out(2)', clearProps: 'transform' })
    }
    if (winner) gsap.delayedCall(1.1, () => setMood('laughing'))
  })

  return (
    <div ref={ref} className="bar result" role="status">
      <Face mood={mood} />
      <div>
        <h2>{winner ? `Ganó ${winner.name}` : 'Nadie ganó'}</h2>
        <p>{detail ?? (winner ? 'Nadie más conservó la cara seria.' : 'Todos salieron de la partida.')}</p>
      </div>
      <div className="bar-actions">{children}</div>
    </div>
  )
}

/** Un solo lugar para lo que pasa y lo que sigue. Un aviso reciente tiene prioridad. */
export default function Game({ room, item, myId, isHost, notice, onStart, onCancel, onNext }) {
  const { phase, winner } = room.game
  const { queue } = room
  const held = room.spins.length > 0
  const able = room.players.filter(canPlay).length
  const pending = pendingToPlay(room, myId)
  const isFault = Boolean(notice?.playerId)

  // El ganador se anuncia cuando ya no quedan retos por cumplir.
  const over = phase === 'over' && !held
  const start = isHost && (
    <button className="button button-main" onClick={onStart} disabled={able < MIN_PLAYERS}>
      <Icon name={over ? 'again' : 'flag'} />{over ? 'Nueva partida' : 'Empezar partida'}
    </button>
  )
  // En pantallas anchas, el siguiente video se pone desde el botón junto a la pantalla.
  const skips = item && queue.length > 0
  const video = isHost && (item || queue.length > 0) && (
    <button className={`button ${skips ? 'only-narrow' : ''}`} onClick={onNext} disabled={held}>
      <Icon name={!item ? 'play' : skips ? 'next' : 'stop'} />
      {skips ? 'Siguiente video' : item ? 'Terminar video' : phase === 'playing' ? 'Poner video' : 'Solo ver'}
    </button>
  )

  if (over) {
    return (
      <Result winner={winner} detail={able < MIN_PLAYERS && isHost ? pending : null}>
        {video}
        {start}
      </Result>
    )
  }

  const alive = room.players.filter(isAlive).length
  const text = () => {
    if (held) return 'El video sigue al terminar el reto.'
    if (phase !== 'playing') return pending ?? (isHost ? 'Todos listos.' : 'Todos listos. El anfitrión empieza la partida.')
    if (item) return `Quedan ${alive} con vidas.`
    if (queue.length > 0) return isHost ? 'Pon el siguiente video para seguir.' : 'El anfitrión pondrá el siguiente video.'
    return 'Agreguen otro video para seguir jugando.'
  }

  return (
    <div className="bar">
      <Status key={notice?.id ?? 'estado'} bounce={Boolean(notice)} isFault={isFault}>
        {notice?.text ?? text()}
      </Status>
      {isHost && (
        <div className="bar-actions">
          {phase === 'playing' && <button className="link-button" onClick={onCancel}>Cancelar partida</button>}
          {video}
          {phase === 'waiting' && start}
        </div>
      )}
    </div>
  )
}

function Status({ bounce, isFault, children }) {
  const ref = useRef(null)
  useGSAP(() => {
    if (!bounce || isCalm()) return
    gsap.from(ref.current, isFault
      ? { scale: 0.6, rotation: -3, duration: 0.55, ease: 'back.out(3)' }
      : { scale: 0.9, duration: 0.55, ease: 'back.out(1.5)' })
  })
  return <p ref={ref} className={`status ${bounce ? 'notice' : ''} ${isFault ? 'notice-fault' : ''}`}>{children}</p>
}
