import { useEffect, useRef } from 'react'
import { gsap, isCalm, useGSAP } from '../lib/motion.js'

/** Ventana sobre la sala. Se cierra con Escape o pulsando fuera. */
export default function Dialog({ title, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  useGSAP(() => {
    if (!isCalm()) gsap.from(ref.current, { scale: 0.92, y: 16, duration: 0.35, ease: 'back.out(2)', clearProps: 'transform' })
  })

  return (
    <dialog ref={ref} className="dialog" aria-label={title}
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onPointerDown={(event) => event.target === ref.current && onClose()}>
      <div>
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  )
}
