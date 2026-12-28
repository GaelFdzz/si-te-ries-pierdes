import { useRef, useState } from 'react'
import { gsap, isCalm, useGSAP } from '../lib/motion.js'

// Todas las bocas tienen los mismos trazos (arriba, derecha, abajo, izquierda),
// así una se transforma en otra.
const MOUTHS = {
  serious: 'M30 66 Q50 66 70 66 Q74 69.5 70 73 Q50 73 30 73 Q26 69.5 30 66 Z',
  laughing: 'M26 58 Q50 58 74 58 Q74 70 66 77 Q50 88 34 77 Q26 70 26 58 Z',
  waiting: 'M45 62 Q50 59 55 62 Q59 69 55 76 Q50 79 45 76 Q41 69 45 62 Z',
}

/** `mood`: serious (listo), waiting (falta estar listo) o laughing (se rió). */
export default function Face({ mood = 'serious' }) {
  const ref = useRef(null)
  // GSAP cambia la boca; React solo pone la primera.
  const [first] = useState(mood)
  const shown = useRef(mood)

  useGSAP(() => {
    if (shown.current === mood) return
    shown.current = mood
    const laughing = mood === 'laughing'
    gsap.to('.mouth-shape', {
      attr: { d: MOUTHS[mood] },
      duration: isCalm() ? 0 : 0.45,
      ease: laughing ? 'back.out(2.5)' : 'power2.out',
    })
    if (laughing && !isCalm()) {
      gsap.fromTo('.face-ink', { y: 0 }, { y: -4, duration: 0.09, repeat: 7, yoyo: true })
    }
  }, { dependencies: [mood], scope: ref })

  return (
    <svg ref={ref} className={`face face-${mood}`} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="50" className="face-skin" />
      <g className="face-ink">
        <ellipse cx="34" cy="40" rx="6.5" ry="10" />
        <ellipse cx="66" cy="40" rx="6.5" ry="10" />
        <path className="mouth-shape" d={MOUTHS[first]} />
      </g>
    </svg>
  )
}
