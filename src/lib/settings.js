export const LIVES_OPTIONS = [1, 2, 3, 4, 5]

export const DEFAULT_SETTINGS = {
  lives: 3,
  roulette: false,
  trigger: 'out', // cuándo gira: 'out' al quedar fuera, 'life' en cada vida perdida
  authors: 'all', // quién agrega retos: 'all' o 'host'
}

const TEXTS = [
  'Cuenta un chiste malo con cara seria',
  'Canta el coro de una canción',
  'Haz tu mejor risa de villano',
  'Baila 15 segundos sin música',
  'Di un trabalenguas tres veces',
  'Habla como robot hasta el próximo video',
  'Imita a alguien de la sala hasta que adivinen',
  'Aguanta una cara ridícula 10 segundos',
]

/** Retos de ejemplo, para que la ruleta nunca empiece vacía. */
export const STARTER_CHALLENGES = TEXTS.map((text, i) => ({ id: `ejemplo-${i}`, text, by: null }))
