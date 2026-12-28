const two = (n) => String(n).padStart(2, '0')

/** Segundos como se leen en un reproductor: 1:05 o 1:02:03. */
export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor(total / 60) % 60
  return hours > 0 ? `${hours}:${two(minutes)}:${two(total % 60)}` : `${minutes}:${two(total % 60)}`
}
