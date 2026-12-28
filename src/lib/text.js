export const NAME_MAX = 20
export const CHALLENGE_MAX = 80

const clean = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

export const cleanName = (name) => clean(name, NAME_MAX)
export const cleanChallenge = (text) => clean(text, CHALLENGE_MAX)
