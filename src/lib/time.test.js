import { expect, it } from 'vitest'
import { formatTime } from './time.js'

it('muestra el tiempo como un reproductor', () => {
  expect([0, 65.9, 600, 3723, undefined, NaN].map(formatTime))
    .toEqual(['0:00', '1:05', '10:00', '1:02:03', '0:00', '0:00'])
})
