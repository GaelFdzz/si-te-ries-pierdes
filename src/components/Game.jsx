import { useRef, useState } from 'react'
import { canPlay, isAlive, MIN_PLAYERS } from '../lib/game.js'
import { gsap, isCalm, useGSAP } from '../lib/motion.js'
import Face from './Face.jsx'
import Icon from './Icon.jsx'
import Settings, { summaryOf } from './Settings.jsx'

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
function Result({ winner, children }) {
  const ref = useRef(null)
  const [mood, setMood] = useState('serious')

  useGSAP(() => {
    if (!isCalm()) {
      gsap.from(ref.current, { scale: 0.9, y: 30, duration: 0.6, ease: 'back.out(2)', clearProps: 'transform' })
    }
    if (winner) gsap.delayedCall(1.1, () => setMood('laughing'))
  })

  return (
    <div ref={ref} className="game result" role="status">
      <Face mood={mood} />
      <div>
        <h2>{winner ? `Ganó ${winner.name}` : 'Nadie ganó'}</h2>
        <p>{winner ? 'Nadie más conservó la cara seria.' : 'Todos salieron de la partida.'}</p>
      </div>
      {children}
    </div>
  )
}

function Rules({ settings, isHost, onChange }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="rules">
      <p>{summaryOf(settings)}</p>
      {isHost && (
        <button className="link-button" onClick={() => setOpen(!open)} aria-expanded={open}>
          <Icon name="settings" />{open ? 'Ocultar configuración' : 'Cambiar configuración'}
        </button>
      )}
      {isHost && open && <Settings settings={settings} onChange={onChange} />}
    </div>
  )
}

/** Estado de la partida para todos; solo el anfitrión la empieza o la termina. */
export default function Game({ room, item, isHost, onStart, onCancel, onSettings }) {
  const { phase, winner } = room.game
  const able = room.players.filter(canPlay).length
  const rules = <Rules settings={room.settings} isHost={isHost} onChange={onSettings} />
  const start = (
    <button className={`button ${phase === 'over' ? 'button-main' : ''}`}
      onClick={onStart} disabled={able < MIN_PLAYERS}>
      <Icon name={phase === 'over' ? 'again' : 'flag'} />
      {phase === 'over' ? 'Nueva partida' : 'Empezar partida'}
    </button>
  )
  const missing = able < MIN_PLAYERS && (
    <p>Para jugar, al menos {MIN_PLAYERS} personas deben estar listas y calibrar su cara seria.</p>
  )

  if (phase === 'playing') {
    const alive = room.players.filter(isAlive).length
    return (
      <div className="game">
        <p>
          Partida en curso, quedan {alive} con vidas.
          {!item && ' Las risas cuentan cuando suena un video.'}
        </p>
        {isHost && <button className="link-button" onClick={onCancel}>Cancelar partida</button>}
      </div>
    )
  }
  // El ganador se anuncia cuando ya no quedan retos por cumplir.
  if (phase === 'over' && room.spins.length > 0) return null
  if (phase === 'over') {
    return (
      <>
        <Result winner={winner}>
          {isHost && start}
          {isHost && missing}
        </Result>
        {rules}
      </>
    )
  }
  return (
    <>
      <div className="game">
        {isHost && start}
        {isHost ? missing : <p>El anfitrión empieza la partida cuando todos estén listos.</p>}
      </div>
      {rules}
    </>
  )
}
