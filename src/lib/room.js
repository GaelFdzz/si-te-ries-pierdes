// Estado de la sala. Solo el anfitrión lo cambia; estas funciones no modifican el original.
import { DEFAULT_SETTINGS, STARTER_CHALLENGES } from './settings.js'
import { cleanName } from './text.js'

export const emptyRoom = {
  players: [],
  queue: [],
  current: null,
  status: 'paused',
  notice: null,
  game: { phase: 'waiting', winner: null }, // waiting, playing, over
  settings: DEFAULT_SETTINGS,
  challenges: STARTER_CHALLENGES,
  spins: [], // giros pendientes; el primero es el que está en pantalla
}

/** Aviso para todos. `playerId` señala a quien cometió una falta. */
export const say = (room, text, playerId = null) => ({
  ...room,
  notice: { id: (room.notice?.id ?? 0) + 1, text, playerId },
})

export function addPlayer(room, { id, name, isHost = false }) {
  if (room.players.some((player) => player.id === id)) return room
  const player = {
    id, name: cleanName(name), ready: isHost, isHost, detecting: false, lives: null, faultAt: null,
  }
  return { ...room, players: [...room.players, player] }
}

export function removePlayer(room, id) {
  const player = room.players.find((p) => p.id === id)
  if (!player) return room
  const players = room.players.filter((p) => p.id !== id)
  return say({ ...room, players }, `${player.name} salió de la sala`)
}

export const setReady = (room, id) => ({
  ...room,
  players: room.players.map((p) => (p.id === id ? { ...p, ready: true } : p)),
})

export function addVideo(room, { id, videoId, playerId }) {
  const player = room.players.find((p) => p.id === playerId)
  if (!player) return room
  return { ...room, queue: [...room.queue, { id, videoId, addedBy: player.name }] }
}

export const removeVideo = (room, id) => ({
  ...room,
  queue: room.queue.filter((item) => item.id !== id),
})

export function nextVideo(room) {
  const [current = null, ...queue] = room.queue
  return { ...room, current, queue, status: 'paused' }
}

/** Salta el video que falló. Ignora avisos tardíos sobre un video anterior. */
export function skipFailed(room, itemId, playerName) {
  if (room.current?.id !== itemId) return room
  const reason = playerName
    ? `${playerName} no puede ver este video, así que se saltó`
    : 'Este video no se puede ver aquí, así que se saltó'
  return say(nextVideo(room), reason)
}
