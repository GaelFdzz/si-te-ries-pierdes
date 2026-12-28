import { useEffect, useRef } from 'react'
import { gsap, isCalm, useGSAP } from '../lib/motion.js'

const SERIOUS = 'M20 30 Q200 30 380 30'
const LAUGH = 'M20 18 Q200 128 380 18'
const HOLDING = 'M20 32 Q200 62 380 24'

/**
 * La portada es una cara que aguanta la risa: llega riéndose, se pone seria y
 * vuelve a tentarse (`tempted`) cuando alguien está por entrar.
 */
export default function LobbyFace({ tempted, problem }) {
  const ref = useRef(null)
  const arrived = useRef(false)

  const { contextSafe } = useGSAP(() => {
    arrived.current = false
    if (isCalm()) {
      arrived.current = true
      return
    }
    gsap.timeline({ onComplete: () => { arrived.current = true } })
      .set('.mouth path', { attr: { d: LAUGH } })
      .set('.eyes i', { scaleY: 0.35 })
      .fromTo('.eyes, .mouth', { y: 0 }, { y: -9, duration: 0.1, repeat: 7, yoyo: true })
      .to('.mouth path', { attr: { d: SERIOUS }, duration: 0.5, ease: 'back.out(3)' }, '+=0.1')
      .to('.eyes i', { scaleY: 1, duration: 0.4, ease: 'back.out(3)' }, '<')
    gsap.timeline({ repeat: -1, delay: 4, repeatDelay: 4.5 })
      .to('.eyes i', { scaleY: 0.08, duration: 0.07, repeat: 1, yoyo: true })
  }, { scope: ref })

  // Los ojos siguen el cursor.
  useEffect(() => {
    if (isCalm()) return
    const move = contextSafe((event) => {
      const box = ref.current.getBoundingClientRect()
      gsap.to('.eyes', {
        x: gsap.utils.clamp(-1, 1, (event.clientX - box.x - box.width / 2) / box.width) * 22,
        y: gsap.utils.clamp(-1, 1, (event.clientY - box.y - box.height / 2) / box.height) * 16,
        duration: 0.5,
        ease: 'power3.out',
        overwrite: 'auto',
      })
    })
    const onMove = (event) => arrived.current && move(event)
    window.addEventListener('pointermove', onMove)
    return () => window.removeEventListener('pointermove', onMove)
  }, [contextSafe])

  useGSAP(() => {
    if (isCalm() || !arrived.current) return
    gsap.killTweensOf('.mouth path')
    gsap.killTweensOf('.mouth')
    gsap.to('.mouth path', {
      attr: { d: tempted ? HOLDING : SERIOUS }, duration: 0.4, ease: 'back.out(2)',
    })
    if (tempted) gsap.fromTo('.mouth', { x: -2.5 }, { x: 2.5, duration: 0.07, repeat: 11, yoyo: true })
    else gsap.to('.mouth', { x: 0, duration: 0.2 })
  }, { dependencies: [tempted], scope: ref })

  // Dice que no con la cabeza cuando algo falla.
  useGSAP(() => {
    if (!problem || isCalm()) return
    gsap.to(ref.current, { keyframes: { x: [0, -16, 14, -9, 5, 0] }, duration: 0.5 })
  }, { dependencies: [problem] })

  return (
    <div className="lobby-face" ref={ref}>
      <div className="eyes" aria-hidden="true"><i /><i /></div>
      <h1>Si te ríes, pierdes</h1>
      <svg className="mouth" viewBox="0 0 400 90" aria-hidden="true">
        <path d={SERIOUS} />
      </svg>
    </div>
  )
}
