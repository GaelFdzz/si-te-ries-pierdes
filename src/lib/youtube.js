const ID = /^[\w-]{11}$/
const PATHS = ['shorts', 'embed', 'live', 'v']

export const isVideoId = (value) => typeof value === 'string' && ID.test(value)

/** Devuelve el id de un enlace de YouTube, o null si no es válido. */
export function parseVideoId(text) {
  const input = String(text ?? '').trim()
  let url
  try {
    url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`)
  } catch {
    return null
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '')
  const parts = url.pathname.split('/').filter(Boolean)
  let id = null
  if (host === 'youtu.be') id = parts[0]
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = PATHS.includes(parts[0]) ? parts[1] : url.searchParams.get('v')
  }
  return isVideoId(id) ? id : null
}

export const thumbnailFor = (videoId) => `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`

// 100: no existe o es privado. 101 y 150: no permite insertarse.
export const isUnplayable = (code) => [100, 101, 150].includes(code)
