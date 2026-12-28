// Reglas de la partida. Igual que en room.js, solo las aplica el anfitrión.
import { PROTECTION_MS } from './laugh.js'
import { nextVideo, removePlayer, say } from './room.js'
import { dropSpins, queueSpin } from './roulette.js'

export const MIN_PLAYERS = 2
// El detector ya espera entre faltas; aquí se deja margen por el retraso de la red.
const FAULT_GAP_MS = PROTECTION_MS - 500

const FAULTS = {
  laugh: (name) => `¡${name} se rió!`,
  away: (name) => `${name} salió de cámara.`,
}

export const canPlay = (player) => player.ready && player.detecting
export const isAlive = (player) => player.lives > 0

export const setDetecting = (room, id, detecting) => ({
  ...room,
  players: room.players.map((p) => (p.id === id ? { ...p, detecting } : p)),
})

/** Qué falta para jugar, dicho para `myId`. Nulo si no falta nada. */
export function pendingToPlay({ players }, myId) {
  if (players.length < MIN_PLAYERS) return 'Invita a alguien más para jugar.'
  const pending = players.filter((p) => !canPlay(p))
  if (pending.length === 0) return null
  if (pending.length > 1) {
    const names = pending.map((p) => (p.id === myId ? 'tú' : p.name))
    return `Faltan por prepararse: ${new Intl.ListFormat('es').format(names)}.`
  }
  const [{ id, name, ready }] = pending
  if (id === myId) return ready ? 'Te falta calibrar tu cara seria.' : 'Te falta pulsar Estoy listo.'
  return `Falta que ${name} ${ready ? 'calibre su cara seria' : 'pulse Estoy listo'}.`
}

/**
 * Empieza una partida, o una nueva. Quien no tiene detector se queda mirando.
 * Si no hay un video puesto, pone el primero de la cola.
 */
export function startGame(room) {
  if (room.players.filter(canPlay).length < MIN_PLAYERS) return room
  const ready = room.current || room.queue.length === 0 ? room : nextVideo(room)
  return {
    ...ready,
    // Las vidas se guardan aquí: la configuración puede cambiar antes de la siguiente.
    game: { phase: 'playing', winner: null, lives: room.settings.lives },
    spins: [],
    players: room.players.map((p) => ({ ...p, lives: canPlay(p) ? room.settings.lives : null, faultAt: null })),
  }
}

export const cancelGame = (room) => ({
  ...room,
  game: { phase: 'waiting', winner: null },
  spins: [],
  players: room.players.map((p) => ({ ...p, lives: null })),
})

/** Termina la partida si queda uno o ninguno con vidas. */
function settle(room) {
  if (room.game.phase !== 'playing') return room
  const alive = room.players.filter(isAlive)
  if (alive.length > 1) return room
  const winner = alive[0] ? { id: alive[0].id, name: alive[0].name } : null
  return { ...room, game: { ...room.game, phase: 'over', winner } }
}

/** Quita una vida. Las faltas solo cuentan mientras suena un video. */
export function fault(room, id, reason, now) {
  const player = room.players.find((p) => p.id === id)
  const counts = room.game.phase === 'playing' && room.current && room.status === 'playing'
  if (!counts || !player || !isAlive(player)) return room
  if (player.faultAt !== null && now - player.faultAt < FAULT_GAP_MS) return room

  const lives = player.lives - 1
  const players = room.players.map((p) => (p.id === id ? { ...p, lives, faultAt: now } : p))
  const left = lives === 0 ? 'Queda fuera.' : lives === 1 ? 'Le queda 1 vida.' : `Le quedan ${lives} vidas.`
  const next = say({ ...room, players }, `${FAULTS[reason](player.name)} ${left}`, id)
  return settle(queueSpin(next, { ...player, lives }))
}

export const leaveGame = (room, id) => settle(dropSpins(removePlayer(room, id), id))
