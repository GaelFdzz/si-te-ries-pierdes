export const BROADCAST_MS = 2000
// Menor que la meta de 1 segundo, para corregir antes de llegar a ella.
export const MAX_DRIFT = 0.5
// Tras un salto el video tarda en cargar; esperar evita saltos en cadena.
export const SEEK_COOLDOWN_MS = 4000

/** Segundo en el que va el anfitrión ahora, según su último aviso. */
export function hostTime(playback, now) {
  const elapsed = playback.status === 'playing' ? (now - playback.receivedAt) / 1000 : 0
  return playback.time + Math.max(0, elapsed)
}

export function shouldSeek({ target, current, now, lastSeekAt }) {
  return Math.abs(target - current) > MAX_DRIFT && now - lastSeekAt >= SEEK_COOLDOWN_MS
}
