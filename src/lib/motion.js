import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'

gsap.registerPlugin(useGSAP)
// En un equipo lento o con la pestaña oculta, las animaciones duran lo mismo:
// la ruleta no debe detener la partida más de la cuenta.
gsap.ticker.lagSmoothing(0)

/** La persona pidió menos movimiento en su sistema. */
export const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export { gsap, useGSAP }
