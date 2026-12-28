import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'

gsap.registerPlugin(useGSAP)

/** La persona pidió menos movimiento en su sistema. */
export const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export { gsap, useGSAP }
