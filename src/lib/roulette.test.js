import { describe, expect, it } from 'vitest'
import * as games from './game.js'
import * as rooms from './room.js'
import * as roulette from './roulette.js'

function setup(settings) {
  let room = rooms.addPlayer(rooms.emptyRoom, { id: 'a', name: 'Ana', isHost: true })
  for (const [id, name] of [['b', 'Beto'], ['c', 'Caro']]) {
    room = rooms.setReady(rooms.addPlayer(room, { id, name }), id)
  }
  for (const id of ['a', 'b', 'c']) room = games.setDetecting(room, id, true)
  room = rooms.nextVideo(rooms.addVideo(room, { id: '1', videoId: 'x', playerId: 'a' }))
  room = roulette.changeSettings({ ...room, status: 'playing' }, { roulette: true, ...settings })
  return room
}
const started = (settings) => games.startGame(setup(settings))
const lose = (room, id, times = 1, from = 0) => {
  for (let i = 0; i < times; i++) room = games.fault(room, id, 'laugh', from + i * 6000)
  return room
}

describe('configuración', () => {
  it('las vidas elegidas son las de la partida', () => {
    expect(started({ lives: 5 }).players.map((p) => p.lives)).toEqual([5, 5, 5])
  })
  it('no cambia a media partida', () => {
    const room = started()
    expect(roulette.changeSettings(room, { lives: 1 })).toBe(room)
  })
})

describe('retos', () => {
  const add = (room, playerId, text = ' Haz  algo ') => roulette.addChallenge(room, { id: 'n', text, playerId })
  it('los agrega cualquiera, o solo el anfitrión si así se configuró', () => {
    expect(add(setup(), 'b').challenges.at(-1)).toEqual({ id: 'n', text: 'Haz algo', by: 'Beto' })
    const strict = setup({ authors: 'host' })
    expect(add(strict, 'b')).toBe(strict)
    expect(add(strict, 'a').challenges).toHaveLength(9)
  })
  it('rechaza vacíos, desconocidos y cambios a media partida', () => {
    const room = setup()
    expect(add(room, 'b', '   ')).toBe(room)
    expect(add(room, 'x')).toBe(room)
    const playing = started()
    expect(add(playing, 'b')).toBe(playing)
    expect(roulette.removeChallenge(playing, 'ejemplo-0')).toBe(playing)
  })
})

describe('cuándo gira', () => {
  it('por defecto, solo al quedar fuera', () => {
    expect(lose(started(), 'b', 2).spins).toEqual([])
    expect(lose(started(), 'b', 3).spins).toMatchObject([{ playerId: 'b', picked: null }])
  })
  it('o en cada vida perdida', () => {
    expect(lose(started({ trigger: 'life' }), 'b', 1).spins).toHaveLength(1)
  })
  it('nunca si está apagada o faltan retos', () => {
    expect(lose(started({ roulette: false }), 'b', 3).spins).toEqual([])
    const few = { ...started(), challenges: [{ id: '1', text: 'x', by: null }] }
    expect(lose(few, 'b', 3).spins).toEqual([])
  })
  it('también para quien pierde al final', () => {
    const room = lose(lose(started({ lives: 1 }), 'b'), 'c')
    expect([room.game.phase, room.spins.length]).toEqual(['over', 2])
  })
})

describe('giro', () => {
  const room = lose(lose(started({ trigger: 'life' }), 'b'), 'c')
  const [first, second] = room.spins

  it('hace fila y solo gira quien perdió o el anfitrión, una vez', () => {
    expect(roulette.spinWheel(room, first.id, 'c')).toBe(room)
    expect(roulette.spinWheel(room, second.id, 'c')).toBe(room)
    const spun = roulette.spinWheel(room, first.id, 'b', () => 0.999)
    expect(spun.spins[0].picked).toBe(7)
    expect(roulette.spinWheel(spun, first.id, 'b')).toBe(spun)
    expect(roulette.spinWheel(room, first.id, 'a', () => 0).spins[0].picked).toBe(0)
  })
  it('al cerrarlo sigue el siguiente, y cerrarlo dos veces no salta otro', () => {
    const closed = roulette.finishSpin(room, first.id, true)
    expect(closed.spins).toEqual([second])
    expect(closed.notice.text).toBe('Beto cumplió su reto')
    expect(roulette.finishSpin(closed, first.id, true)).toBe(closed)
  })
  it('quien se va pierde su turno, y otra partida limpia la fila', () => {
    expect(games.leaveGame(room, 'b').spins).toEqual([second])
    expect(games.startGame(room).spins).toEqual([])
    expect(games.cancelGame(room).spins).toEqual([])
  })
  it('usa como mucho 12 retos distintos', () => {
    const challenges = Array.from({ length: 30 }, (_, i) => ({ id: `${i}`, text: `r${i}`, by: null }))
    const [spin] = lose({ ...started(), challenges }, 'b', 3).spins
    expect(new Set(spin.options).size).toBe(12)
  })
})
