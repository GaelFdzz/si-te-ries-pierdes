import { useRef } from 'react'
import { gsap, isCalm, useGSAP } from '../lib/motion.js'

/** Elemento de lista que entra con un rebote, para notar qué se agregó. */
export default function PopIn(props) {
  const ref = useRef(null)
  useGSAP(() => {
    if (isCalm()) return
    gsap.from(ref.current, { scale: 0.8, y: 14, duration: 0.5, ease: 'back.out(2)', clearProps: 'transform' })
  })
  return <li ref={ref} {...props} />
}
