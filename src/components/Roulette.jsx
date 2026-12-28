import { useRef, useState } from 'react'
import { gsap, isCalm, useGSAP } from '../lib/motion.js'
import Face from './Face.jsx'
import Icon from './Icon.jsx'

const TURNS = 6
const SECONDS = 5
const LINE_MAX = 17
const COLORS = ['slice-yellow', 'slice-lilac', 'slice-tongue']

const point = (angle, radius) => {
  const radians = ((angle - 90) * Math.PI) / 180
  return `${(100 + radius * Math.cos(radians)).toFixed(2)} ${(100 + radius * Math.sin(radians)).toFixed(2)}`
}

const slicePath = (from, to) =>
  `M100 100 L${point(from, 96)} A96 96 0 ${to - from > 180 ? 1 : 0} 1 ${point(to, 96)} Z`

// La última rebanada toca a la primera: no deben compartir color.
const colorOf = (i, count) => COLORS[i === count - 1 && i % 3 === 0 ? 1 : i % 3]

const shorten = (text) => (text.length > LINE_MAX ? `${text.slice(0, LINE_MAX - 1).trimEnd()}…` : text)

/** Parte el reto en dos renglones; el texto completo sale al detenerse la ruleta. */
function linesOf(text) {
  if (text.length <= LINE_MAX) return [text]
  const cut = text.lastIndexOf(' ', LINE_MAX)
  return cut < 1 ? [shorten(text)] : [text.slice(0, cut), shorten(text.slice(cut + 1))]
}

function Wheel({ options, picked, onLanded, landed }) {
  const ref = useRef(null)
  const size = 360 / options.length

  useGSAP(() => {
    if (picked === null) return
    const target = 360 * TURNS - (picked + 0.5) * size
    if (isCalm()) {
      gsap.set('.wheel', { rotation: target, svgOrigin: '100 100' })
      onLanded()
      return
    }
    // La punta brinca cada vez que pasa una rebanada.
    let passed = 0
    const wheel = { rotation: 0 }
    gsap.to(wheel, {
      rotation: target,
      duration: SECONDS,
      ease: 'power4.out',
      onUpdate() {
        gsap.set('.wheel', { rotation: wheel.rotation, svgOrigin: '100 100' })
        const now = Math.floor(wheel.rotation / size)
        if (now === passed) return
        passed = now
        gsap.fromTo('.pointer', { rotation: -22 },
          { rotation: 0, duration: 0.2, svgOrigin: '100 -4', overwrite: true })
      },
      onComplete: onLanded,
    })
  }, { dependencies: [picked], scope: ref })

  return (
    <svg ref={ref} className="roulette-wheel" viewBox="0 -6 200 206" aria-hidden="true">
      <g className="wheel">
        {options.map((text, i) => (
          <g key={i}>
            <path d={slicePath(i * size, (i + 1) * size)} className={colorOf(i, options.length)} />
            <text dominantBaseline="central" textAnchor="end"
              transform={`rotate(${(i + 0.5) * size - 90} 100 100)`}>
              {linesOf(text).map((line, row, { length }) => (
                <tspan key={row} x="187" y={100 + (row - (length - 1) / 2) * 7.5}>{line}</tspan>
              ))}
            </text>
          </g>
        ))}
      </g>
      <svg className="hub" x="78" y="78" width="44" height="44"><Face mood={landed ? 'laughing' : 'serious'} /></svg>
      <path className="pointer" d="M92 -4 H108 L100 8 Z" />
    </svg>
  )
}

/** El reto en turno. Todos lo ven; lo gira quien perdió, o el anfitrión por él. */
export default function Roulette({ spin, myId, isHost, onSpin, onFinish }) {
  const ref = useRef(null)
  const [landed, setLanded] = useState(false)
  const mine = spin.playerId === myId
  const result = landed ? spin.options[spin.picked] : null

  useGSAP(() => {
    if (!isCalm()) gsap.from(ref.current, { scale: 0.9, duration: 0.5, ease: 'back.out(2)', clearProps: 'transform' })
  })
  useGSAP(() => {
    if (landed && !isCalm()) gsap.from('.challenge', { scale: 0.6, rotation: -3, duration: 0.6, ease: 'back.out(3)' })
  }, { dependencies: [landed], scope: ref })

  return (
    <div ref={ref} className="roulette">
      <Wheel options={spin.options} picked={spin.picked} landed={landed} onLanded={() => setLanded(true)} />
      <div className="roulette-side">
        <h2>{mine ? 'Te toca un reto' : `Reto para ${spin.name}`}</h2>
        <p className={result ? 'challenge' : ''} role="status">
          {result}
          {!result && spin.picked !== null && 'Girando…'}
          {spin.picked === null && (mine ? 'Gira la ruleta y cumple lo que salga.' : `${spin.name} debe girar la ruleta.`)}
        </p>
        <div className="roulette-actions">
          {spin.picked === null && (mine || isHost) && (
            <button className="button button-main" onClick={() => onSpin(spin.id)}>
              <Icon name="wheel" />{mine ? 'Girar' : `Girar por ${spin.name}`}
            </button>
          )}
          {isHost && landed && (
            <button className="button button-main" onClick={() => onFinish(spin.id, true)}>
              <Icon name="check" />Reto cumplido
            </button>
          )}
          {isHost && (
            <button className="link-button" onClick={() => onFinish(spin.id, false)}>Saltar reto</button>
          )}
        </div>
      </div>
    </div>
  )
}
