// Retos y ruleta. Igual que en room.js, solo lo aplica el anfitrión.
import { say } from './room.js'
import { cleanChallenge } from './text.js'

export const MAX_CHALLENGES = 40
export const MIN_CHALLENGES = 2
// Más rebanadas no se alcanzan a leer; si hay más retos, se sortean cuáles entran.
export const MAX_SLICES = 12

const isPlaying = (room) => room.game.phase === 'playing'

export function changeSettings(room, settings) {
  return isPlaying(room) ? room : { ...room, settings: { ...room.settings, ...settings } }
}

export function addChallenge(room, { id, text, playerId }) {
  const player = room.players.find((p) => p.id === playerId)
  const clean = cleanChallenge(text)
  const allowed = player && (player.isHost || room.settings.authors === 'all')
  if (!allowed || !clean || isPlaying(room) || room.challenges.length >= MAX_CHALLENGES) return room
  return { ...room, challenges: [...room.challenges, { id, text: clean, by: player.name }] }
}

export function removeChallenge(room, id) {
  if (isPlaying(room)) return room
  return { ...room, challenges: room.challenges.filter((c) => c.id !== id) }
}

function shuffle(list, random) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/** Pone en la fila el giro de quien perdió, si la configuración lo pide. */
export function queueSpin(room, player, random = Math.random) {
  const { roulette, trigger } = room.settings
  const due = roulette && (trigger === 'life' || player.lives === 0)
  if (!due || room.challenges.length < MIN_CHALLENGES) return room
  const options = shuffle(room.challenges, random).slice(0, MAX_SLICES).map((c) => c.text)
  const spin = {
    id: `${player.id}-${player.lives}`, playerId: player.id, name: player.name, options, picked: null,
  }
  return { ...room, spins: [...room.spins, spin] }
}

/** Sortea el reto. Solo gira quien perdió, o el anfitrión en su lugar. */
export function spinWheel(room, spinId, byId, random = Math.random) {
  const [spin, ...rest] = room.spins
  const by = room.players.find((p) => p.id === byId)
  if (spin?.id !== spinId || spin.picked !== null) return room
  if (byId !== spin.playerId && !by?.isHost) return room
  const picked = Math.floor(random() * spin.options.length)
  return { ...room, spins: [{ ...spin, picked }, ...rest] }
}

/** Cierra el reto en turno, cumplido o saltado, y da paso al siguiente. */
export function finishSpin(room, spinId, done) {
  const [spin, ...spins] = room.spins
  if (spin?.id !== spinId) return room
  return say({ ...room, spins }, done ? `${spin.name} cumplió su reto` : `Se saltó el reto de ${spin.name}`)
}

export const dropSpins = (room, playerId) => ({
  ...room,
  spins: room.spins.filter((spin) => spin.playerId !== playerId),
})
