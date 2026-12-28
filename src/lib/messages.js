import { isVideoId } from './youtube.js'

export const NAME_MAX = 20

export const cleanName = (name) =>
  String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX)

const isText = (value) => typeof value === 'string'
const isTime = (value) => Number.isFinite(value) && value >= 0

// Mensajes que acepta el anfitrión.
const FROM_PLAYER = {
  join: (m) => isText(m.name) && cleanName(m.name) !== '',
  ready: () => true,
  ping: () => true,
  detector: (m) => typeof m.on === 'boolean',
  laughed: (m) => ['laugh', 'away'].includes(m.reason),
  add_video: (m) => isVideoId(m.videoId),
  video_error: (m) => isText(m.itemId) && Number.isInteger(m.code),
}

// Mensajes que acepta un jugador.
const FROM_HOST = {
  state: (m) => Array.isArray(m.players) && Array.isArray(m.queue) && isText(m.game?.phase),
  playback: (m) =>
    m.item === null ||
    (isText(m.item?.id) &&
      isVideoId(m.item.videoId) &&
      ['playing', 'paused'].includes(m.status) &&
      isTime(m.time)),
}

const isValid = (rules, message) =>
  Boolean(message) && Object.hasOwn(rules, message.type) && rules[message.type](message)

export const isPlayerMessage = (message) => isValid(FROM_PLAYER, message)
export const isHostMessage = (message) => isValid(FROM_HOST, message)
