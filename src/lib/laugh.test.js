import { describe, expect, it } from 'vitest'
import { readFace, rearm, startCalibration, step } from './laugh.js'

const SERIOUS = { smile: 0.05, jaw: 0.02 }
const LAUGH = { smile: 0.8, jaw: 0.4 }

/** Pasa `ms` con la cara que devuelve `at(ms transcurridos)`. */
function run(state, ms, at) {
  const events = []
  for (let t = 0; t < ms; t += 100) {
    state = step(state, typeof at === 'function' ? at(t) : at, state.at + 100)
    if (state.event) events.push(state.event)
  }
  return { state, events }
}
const ready = (face = SERIOUS) => run(startCalibration(0), 3000, face).state

describe('calibración', () => {
  it('dura 3 segundos con la cara visible', () => {
    expect(run(startCalibration(0), 2900, SERIOUS).state.phase).toBe('calibrating')
    expect(ready().phase).toBe('watching')
    expect(ready().base.smile).toBeCloseTo(0.05)
  })
  it('se detiene si no se ve la cara', () => {
    const { state } = run(startCalibration(0), 10000, null)
    expect([state.phase, state.elapsed, state.away]).toEqual(['calibrating', 0, true])
  })
  it('se repite si la persona sonreía', () => {
    const state = ready(LAUGH)
    expect([state.phase, state.retry]).toEqual(['calibrating', true])
  })
})

describe('risa', () => {
  it('cuenta al mantenerse 1 segundo', () => {
    expect(run(ready(), 900, LAUGH).events).toEqual([])
    expect(run(ready(), 1000, LAUGH).events).toEqual(['laugh'])
  })
  it('cuenta aunque tenga cortes breves', () => {
    expect(run(ready(), 2500, (t) => (t % 500 === 0 ? SERIOUS : LAUGH)).events).toEqual(['laugh'])
  })
  it('protege 5 segundos y luego vuelve a contar', () => {
    expect(run(ready(), 6900, LAUGH).events).toEqual(['laugh'])
    expect(run(ready(), 7100, LAUGH).events).toEqual(['laugh', 'laugh'])
  })
  it('al empezar a contar, lo anterior no protege', () => {
    const { state } = run(ready(), 1000, LAUGH)
    expect(run(state, 1000, LAUGH).events).toEqual([])
    expect(run(rearm(state), 1000, LAUGH).events).toEqual(['laugh'])
  })
  it('ignora hablar, bostezar y sonrisas de un momento', () => {
    const talking = (t) => ({ smile: 0.15, jaw: t % 400 < 200 ? 0.6 : 0.1 })
    expect(run(ready(), 20000, talking).events).toEqual([])
    expect(run(ready(), 20000, { smile: 0.05, jaw: 1 }).events).toEqual([])
    expect(run(ready(), 20000, (t) => (t % 2000 < 600 ? LAUGH : SERIOUS)).events).toEqual([])
  })
  it('mide contra la cara de cada quien', () => {
    const smiley = { smile: 0.35, jaw: 0 }
    expect(run(ready(smiley), 10000, { smile: 0.5, jaw: 0 }).events).toEqual([])
  })
})

describe('cara fuera de cámara', () => {
  it('avisa enseguida y penaliza a los 3 segundos', () => {
    const soon = run(ready(), 2900, null)
    expect([soon.state.away, soon.events]).toEqual([true, []])
    expect(run(ready(), 3000, null).events).toEqual(['away'])
  })
  it('una página congelada no penaliza de golpe', () => {
    const state = ready()
    expect(step(state, null, state.at + 60000).event).toBeNull()
  })
})

it('lee los gestos de MediaPipe', () => {
  const categories = [
    { categoryName: 'mouthSmileLeft', score: 0.4 },
    { categoryName: 'mouthSmileRight', score: 0.6 },
    { categoryName: 'jawOpen', score: 0.3 },
  ]
  expect(readFace(categories)).toEqual({ smile: 0.5, jaw: 0.3 })
})
