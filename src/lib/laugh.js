// Reglas del detector. Reciben los gestos medidos en cada momento y no dependen
// de la cámara, para poder probarlas. Los umbrales se ajustan jugando.
export const CALIBRATION_MS = 3000
export const LAUGH_MS = 1000
export const AWAY_MS = 3000
export const PROTECTION_MS = 5000

const LAUGH_SCORE = 0.4 // sonrisa, más un poco de boca abierta
const MIN_SMILE = 0.25 // sin sonrisa no hay risa: hablar solo abre la boca
const JAW_WEIGHT = 0.3
const MAX_SERIOUS_SMILE = 0.4
// Si la página se congela un momento, ese hueco no cuenta entero.
const MAX_STEP_MS = 250

/** Gestos entre 0 y 1 a partir de los blendshapes de MediaPipe. */
export function readFace(categories) {
  const score = (name) => categories.find((c) => c.categoryName === name)?.score ?? 0
  return {
    smile: (score('mouthSmileLeft') + score('mouthSmileRight')) / 2,
    jaw: score('jawOpen'),
  }
}

export const startCalibration = (now) => ({
  phase: 'calibrating',
  at: now,
  elapsed: 0,
  count: 0,
  base: { smile: 0, jaw: 0 },
  away: false,
  retry: false, // la calibración anterior salió con sonrisa
})

/** Olvida lo acumulado, para que lo ocurrido antes no cuente ni proteja. */
export const rearm = (state) =>
  state?.phase === 'watching' ? { ...state, laughing: 0, missing: 0, protection: 0 } : state

/** Qué tan cerca está de contar como risa; desde 1 cuenta. */
export function laughLevel(face, base) {
  const smile = Math.max(0, face.smile - base.smile)
  const jaw = Math.max(0, face.jaw - base.jaw)
  return Math.min((smile + JAW_WEIGHT * jaw) / LAUGH_SCORE, smile / MIN_SMILE)
}

function calibrate(state, face, now, dt) {
  // Sin cara, la cuenta se detiene.
  if (!face) return { ...state, at: now, away: true }
  const count = state.count + 1
  const base = {
    smile: state.base.smile + (face.smile - state.base.smile) / count,
    jaw: state.base.jaw + (face.jaw - state.base.jaw) / count,
  }
  const elapsed = state.elapsed + dt
  if (elapsed < CALIBRATION_MS) return { ...state, at: now, elapsed, count, base, away: false }
  if (base.smile > MAX_SERIOUS_SMILE) return { ...startCalibration(now), retry: true }
  return {
    phase: 'watching', at: now, base, away: false,
    level: 0, laughing: 0, missing: 0, protection: 0, event: null,
  }
}

/**
 * Avanza el detector. `face` es null si no se ve la cara.
 * `event` es 'laugh' o 'away' solo en el paso en que ocurre.
 */
export function step(state, face, now) {
  const dt = Math.min(Math.max(0, now - state.at), MAX_STEP_MS)
  if (state.phase === 'calibrating') return calibrate(state, face, now, dt)

  const level = face ? laughLevel(face, state.base) : 0
  const next = { ...state, at: now, level, away: !face, event: null }
  if (state.protection > 0) {
    return { ...next, protection: Math.max(0, state.protection - dt), laughing: 0, missing: 0 }
  }
  // Una risa real tiene cortes breves: se descuenta en vez de empezar de cero.
  next.laughing = level >= 1 ? state.laughing + dt : Math.max(0, state.laughing - 2 * dt)
  next.missing = face ? 0 : state.missing + dt

  if (next.laughing >= LAUGH_MS) next.event = 'laugh'
  else if (next.missing >= AWAY_MS) next.event = 'away'
  return next.event ? { ...next, protection: PROTECTION_MS, laughing: 0, missing: 0 } : next
}
