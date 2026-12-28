import { describe, expect, it } from 'vitest'
import { createCode, normalizeCode } from './code.js'
import { isHostMessage, isPlayerMessage } from './messages.js'
import * as rooms from './room.js'
import { hostTime, shouldSeek } from './sync.js'
import { parseVideoId } from './youtube.js'

const ID = 'dQw4w9WgXcQ'

describe('enlaces de YouTube', () => {
  it.each([
    `https://www.youtube.com/watch?v=${ID}&t=10s`,
    `https://www.youtube.com/watch?list=abc&v=${ID}`,
    `https://youtu.be/${ID}?si=abc`,
    `https://m.youtube.com/shorts/${ID}`,
    `https://music.youtube.com/watch?v=${ID}`,
    `youtube.com/live/${ID}`,
  ])('acepta %s', (link) => expect(parseVideoId(link)).toBe(ID))

  it.each(['', 'hola', `https://vimeo.com/${ID}`, `https://notyoutube.com/watch?v=${ID}`,
    'https://youtube.com/watch?v=corto', 'https://youtube.com/@canal'])(
    'rechaza "%s"', (link) => expect(parseVideoId(link)).toBeNull())
})

it('los códigos sobreviven a normalizarse', () => {
  const code = createCode()
  expect(code).toHaveLength(5)
  expect(normalizeCode(` ${code.toLowerCase()} `)).toBe(code)
})

describe('mensajes', () => {
  it('rechaza lo que no cumple el formato', () => {
    for (const bad of [null, 'x', {}, { type: 'toString' }, { type: 'join', name: '  ' },
      { type: 'add_video', videoId: '<script>' }]) expect(isPlayerMessage(bad)).toBe(false)
    expect(isPlayerMessage({ type: 'state', players: [], queue: [] })).toBe(false)
    expect(isHostMessage({ type: 'playback', item: { id: 'a', videoId: ID }, status: 'playing', time: NaN })).toBe(false)
  })
  it('acepta los válidos', () => {
    expect(isPlayerMessage({ type: 'join', name: 'Ana' })).toBe(true)
    expect(isHostMessage({ type: 'playback', item: null })).toBe(true)
  })
})

describe('sincronización', () => {
  it('avanza solo mientras se reproduce', () => {
    const base = { time: 10, receivedAt: 1000 }
    expect(hostTime({ ...base, status: 'playing' }, 2500)).toBe(11.5)
    expect(hostTime({ ...base, status: 'paused' }, 2500)).toBe(10)
  })
  it('salta solo si hay desfase y ya pasó la espera', () => {
    const base = { target: 10, now: 10000, lastSeekAt: 0 }
    expect(shouldSeek({ ...base, current: 9.6 })).toBe(false)
    expect(shouldSeek({ ...base, current: 9 })).toBe(true)
    expect(shouldSeek({ ...base, current: 11 })).toBe(true)
    expect(shouldSeek({ ...base, current: 9, lastSeekAt: 8000 })).toBe(false)
  })
})

describe('sala', () => {
  let room = rooms.addPlayer(rooms.emptyRoom, { id: 'h', name: 'Gael', isHost: true })
  room = rooms.addPlayer(room, { id: 'a', name: ' Ana ' })
  room = rooms.addVideo(room, { id: '1', videoId: ID, playerId: 'a' })
  room = rooms.addVideo(room, { id: '2', videoId: ID, playerId: 'h' })

  it('no duplica jugadores ni acepta videos de desconocidos', () => {
    expect(rooms.addPlayer(room, { id: 'a', name: 'Otra' })).toBe(room)
    expect(rooms.addVideo(room, { id: '3', videoId: ID, playerId: 'x' })).toBe(room)
    expect(room.queue[0].addedBy).toBe('Ana')
  })
  it('avanza la cola hasta quedar vacía', () => {
    const first = rooms.nextVideo(room)
    expect([first.current.id, first.queue.length]).toEqual(['1', 1])
    expect(rooms.nextVideo(rooms.nextVideo(first)).current).toBeNull()
  })
  it('un error repetido no salta el siguiente video', () => {
    const failed = rooms.skipFailed(rooms.nextVideo(room), '1', 'Ana')
    expect(failed.current.id).toBe('2')
    expect(rooms.skipFailed(failed, '1', 'Gael')).toBe(failed)
  })
})
