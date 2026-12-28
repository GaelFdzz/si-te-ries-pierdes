import { describe, expect, it } from 'vitest'
import * as games from './game.js'
import * as rooms from './room.js'

const ids = (room) => room.players.map((p) => p.lives)

/** Sala con un video sonando; `detecting` son los jugadores con detector. */
function setup(detecting = ['a', 'b', 'c']) {
  let room = rooms.addPlayer(rooms.emptyRoom, { id: 'a', name: 'Ana', isHost: true })
  room = rooms.addPlayer(room, { id: 'b', name: 'Beto' })
  room = rooms.addPlayer(room, { id: 'c', name: 'Caro' })
  for (const id of ['b', 'c']) room = rooms.setReady(room, id)
  for (const id of detecting) room = games.setDetecting(room, id, true)
  room = rooms.nextVideo(rooms.addVideo(room, { id: '1', videoId: 'x', playerId: 'a' }))
  return { ...room, status: 'playing' }
}
const laughs = (room, id, times, from = 0) => {
  for (let i = 0; i < times; i++) room = games.fault(room, id, 'laugh', from + i * 6000)
  return room
}

describe('empezar', () => {
  it('da 3 vidas a quien tiene detector y deja mirando al resto', () => {
    expect(ids(games.startGame(setup(['a', 'b'])))).toEqual([3, 3, null])
  })
  it('necesita 2 jugadores listos con detector', () => {
    const alone = setup(['a'])
    expect(games.startGame(alone)).toBe(alone)
  })
})

describe('preparación', () => {
  const missing = (room, id = 'a') => games.pendingToPlay(room, id)
  it('dice quién falta y qué le falta', () => {
    expect(missing(setup())).toBe(null)
    expect(missing(setup(['a', 'b']))).toBe('Falta que Caro calibre su cara seria.')
    expect(missing(setup(['a', 'b']), 'c')).toBe('Te falta calibrar tu cara seria.')
    expect(missing(setup(['c']))).toBe('Faltan por prepararse: tú y Beto.')
    expect(missing(rooms.emptyRoom)).toBe('Invita a alguien más para jugar.')
  })
  it('empezar pone el primer video de la cola, sin cortar el que ya suena', () => {
    const queued = rooms.addVideo(setup(), { id: '2', videoId: 'y', playerId: 'a' })
    expect(games.startGame(queued).current.id).toBe('1')
    const started = games.startGame({ ...queued, current: null })
    expect([started.current.id, started.queue]).toEqual(['2', []])
  })
})

describe('faltas', () => {
  it('quitan una vida y avisan quién fue', () => {
    const room = games.fault(games.startGame(setup()), 'b', 'laugh', 0)
    expect(ids(room)).toEqual([3, 2, 3])
    expect(room.notice).toMatchObject({ text: '¡Beto se rió! Le quedan 2 vidas.', playerId: 'b' })
  })
  it('respetan la protección de cada jugador', () => {
    let room = games.fault(games.startGame(setup()), 'b', 'laugh', 0)
    expect(games.fault(room, 'b', 'away', 4000)).toBe(room)
    room = games.fault(room, 'c', 'laugh', 4000)
    expect(ids(games.fault(room, 'b', 'away', 5000))).toEqual([3, 1, 2])
  })
  it('no cuentan sin partida, en pausa, ni para quien mira o ya perdió', () => {
    const idle = setup()
    expect(games.fault(idle, 'b', 'laugh', 0)).toBe(idle)
    const paused = { ...games.startGame(setup()), status: 'paused' }
    expect(games.fault(paused, 'b', 'laugh', 0)).toBe(paused)
    const watching = games.startGame(setup(['a', 'b']))
    expect(games.fault(watching, 'c', 'laugh', 0)).toBe(watching)
    const out = laughs(games.startGame(setup()), 'b', 3)
    expect(games.fault(out, 'b', 'laugh', 60000)).toBe(out)
  })
})

describe('final', () => {
  it('gana el último con vidas', () => {
    let room = laughs(games.startGame(setup()), 'b', 3)
    expect(room.game.phase).toBe('playing')
    room = laughs(room, 'a', 3)
    expect(room.game).toMatchObject({ phase: 'over', winner: { id: 'c', name: 'Caro' } })
  })
  it('también si los demás se van', () => {
    let room = games.leaveGame(games.startGame(setup()), 'b')
    expect(room.game.phase).toBe('playing')
    room = games.leaveGame(room, 'c')
    expect(room.game.winner.name).toBe('Ana')
  })
  it('quien se va sin partida no la termina', () => {
    expect(games.leaveGame(setup(), 'b').game.phase).toBe('waiting')
  })
  it('una nueva partida devuelve las vidas e incluye a quien miraba', () => {
    let room = laughs(games.startGame(setup(['a', 'b'])), 'b', 3)
    expect(room.game.winner.name).toBe('Ana')
    room = games.startGame(games.setDetecting(room, 'c', true))
    expect([ids(room), room.game.phase]).toEqual([[3, 3, 3], 'playing'])
    expect(ids(games.fault(room, 'b', 'laugh', 12100))).toEqual([3, 2, 3])
  })
  it('se puede cancelar', () => {
    const room = games.cancelGame(games.startGame(setup()))
    expect([ids(room), room.game.phase]).toEqual([[null, null, null], 'waiting'])
  })
})
