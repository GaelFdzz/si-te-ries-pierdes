import { useId, useRef } from 'react'
import { gsap, isCalm, useGSAP } from '../lib/motion.js'

// Dibujados para el juego, con las formas gruesas y redondas de las caras.
// `line` son trazos; `solid`, rellenos con las esquinas suavizadas.
const line = (d, width = 3) => <path d={d} fill="none" strokeWidth={width} />
const solid = (d, width = 2) => <path d={d} strokeWidth={width} />

const MIC = (
  <>
    <rect x="8.2" y="2.5" width="7.6" height="12" rx="3.8" stroke="none" />
    {line('M4.8 11.5a7.2 7.2 0 0 0 14.4 0M12 19v2', 2.6)}
  </>
)

const SHAPES = {
  copy: (
    <>
      <rect x="3" y="3" width="11.5" height="11.5" rx="3.5" fill="none" strokeWidth="2.6" />
      <rect x="8.5" y="8.5" width="13" height="13" rx="4" stroke="none" />
    </>
  ),
  check: line('M4.5 12.8 9.8 18 19.5 6.8', 3.8),
  exit: (
    <>
      <path fillRule="evenodd" stroke="none"
        d="M6 2.5h4.5a3.5 3.5 0 0 1 3.5 3.5v12a3.5 3.5 0 0 1-3.5 3.5H6A3.5 3.5 0 0 1 2.5 18V6A3.5 3.5 0 0 1 6 2.5Zm4.3 8a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2Z" />
      {line('M17 12h4.6M19.4 9l2.4 3-2.4 3', 2.6)}
    </>
  ),
  play: solid('M7.5 5.8 18 12 7.5 18.2Z', 4),
  next: <>{solid('M5 6.8 12.5 12 5 17.2Z', 3.4)}{line('M19.3 5.5v13', 3.6)}</>,
  stop: <rect x="4.5" y="4.5" width="15" height="15" rx="4.5" stroke="none" />,
  flag: <>{line('M5 3.5v17.3')}{solid('M5 5c5-2.4 8.5 2 14.5 0v8.5c-6 2-9.5-2.4-14.5 0Z')}</>,
  again: <>{line('M19.2 13.5a7.4 7.4 0 1 1-2.3-7')}{solid('M20 3.8v5.2h-5.2Z', 2.4)}</>,
  plus: line('M12 4.5v15M4.5 12h15', 3.8),
  cross: line('M6 6l12 12M18 6 6 18', 3.6),
  camera: (
    <>
      <rect x="1.8" y="5.5" width="14" height="13" rx="4" stroke="none" />
      {solid('M18.8 11.3 21.3 9v6l-2.5-2.3Z', 2.2)}
    </>
  ),
  mic: MIC,
  crown: solid('M3.5 8 8 11.5 12 5.2l4 6.3L20.5 8l-1.7 10.3H5.2Z', 2.4),
  pause: (
    <>
      <rect x="5" y="4" width="5" height="16" rx="1.8" stroke="none" />
      <rect x="14" y="4" width="5" height="16" rx="1.8" stroke="none" />
    </>
  ),
  sound: (
    <>
      {solid('M3.5 9.5h3.5L11.5 5.5v13L7 14.5H3.5Z', 2)}
      {line('M15.5 9.2a4 4 0 0 1 0 5.6M18.3 6.2a8.2 8.2 0 0 1 0 11.6', 2.4)}
    </>
  ),
  'sound-off': (
    <>
      {solid('M3.5 9.5h3.5L11.5 5.5v13L7 14.5H3.5Z', 2)}
      {line('m16 9.5 5 5M21 9.5l-5 5', 2.4)}
    </>
  ),
  expand: line('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', 2.8),
  shrink: line('M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5', 2.8),
  settings: (
    <>
      {line('M3.5 7.5h17M3.5 16.5h17', 2.8)}
      <circle cx="8.5" cy="7.5" r="3.7" stroke="none" />
      <circle cx="15.5" cy="16.5" r="3.7" stroke="none" />
    </>
  ),
  wheel: (
    <>
      {solid('M12.0 12.5L6.3 9.2A6.6 6.6 0 0 1 17.7 9.2ZM13.3 14.8L19.0 11.5A6.6 6.6 0 0 1 13.3 21.4ZM10.7 14.8L10.7 21.4A6.6 6.6 0 0 1 5.0 11.4Z', 1.2)}
      {solid('M9.4 1.6h5.2L12 5.4Z', 1.4)}
    </>
  ),
  // Una cara seria encuadrada.
  calibrate: (
    <>
      {line('M2.5 7.5V6A3.5 3.5 0 0 1 6 2.5h1.5M16.5 2.5H18A3.5 3.5 0 0 1 21.5 6v1.5M21.5 16.5V18a3.5 3.5 0 0 1-3.5 3.5h-1.5M7.5 21.5H6A3.5 3.5 0 0 1 2.5 18v-1.5', 2.5)}
      <ellipse cx="9" cy="9.8" rx="1.4" ry="2.1" stroke="none" />
      <ellipse cx="15" cy="9.8" rx="1.4" ry="2.1" stroke="none" />
      {line('M8.3 15.8h7.4', 2.4)}
    </>
  ),
}

function MutedMic() {
  const id = useId()
  return (
    <>
      <mask id={id} stroke="none">
        <rect width="24" height="24" fill="#fff" />
        <path d="M3.5 3.5 20.5 20.5" stroke="#000" strokeWidth="6.5" />
      </mask>
      <g mask={`url(#${id})`}>{MIC}</g>
      {line('M3.5 3.5 20.5 20.5', 2.8)}
    </>
  )
}

/** Al cambiar de `name`, el nuevo dibujo entra con un pequeño rebote. */
export default function Icon({ name }) {
  const ref = useRef(null)
  const shown = useRef(name)

  useGSAP(() => {
    if (shown.current === name) return
    shown.current = name
    if (isCalm()) return
    gsap.fromTo(ref.current, { scale: 0.3, rotation: -35 },
      { scale: 1, rotation: 0, duration: 0.45, ease: 'back.out(3)' })
  }, [name])

  return (
    <svg ref={ref} className="icon" viewBox="0 0 24 24" aria-hidden="true">
      {name === 'mic-off' ? <MutedMic /> : SHAPES[name]}
    </svg>
  )
}
