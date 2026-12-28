import { cleanChallenge, cleanName } from './text.js'
import { isVideoId } from './youtube.js'

const isText = (value) => typeof value === 'string'
const isTime = (value) => Number.isFinite(value) && value >= 0

// Mensajes que acepta el anfitrión.
const FROM_PLAYER = {
  join: (m) => isText(m.name) && cleanName(m.name) !== '',
  ready: () => true,
  ping: () => true,
  detector: (m) => typeof m.on === 'boolean',
  add_challenge: (m) => isText(m.text) && cleanChallenge(m.text) !== '',
  spin: (m) => isText(m.spinId),
  laughed: (m) => ['laugh', 'away'].includes(m.reason),
  add_video: (m) => isVideoId(m.videoId),
  video_error: (m) => isText(m.itemId) && Number.isInteger(m.code),
}

// Mensajes que acepta un jugador.
const FROM_HOST = {
  state: (m) =>
    [m.players, m.queue, m.challenges, m.spins].every(Array.isArray) &&
    isText(m.game?.phase) && Number.isInteger(m.settings?.lives),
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
