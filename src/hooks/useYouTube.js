import { useEffect, useRef, useState } from 'react'

let api = null

function loadApi() {
  api ??= new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT)
    window.onYouTubeIframeAPIReady = () => resolve(window.YT)
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.onerror = () => {
      api = null
      script.remove()
      reject(new Error('No cargó la API de YouTube'))
    }
    document.head.append(script)
  })
  return api
}

/** Crea un reproductor dentro de `mountRef`. `player` es null hasta que está listo. */
export function useYouTube({ onState, onError, onBlocked }) {
  const mountRef = useRef(null)
  const handlers = useRef({})
  const [player, setPlayer] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    handlers.current = { onState, onError, onBlocked }
  })

  useEffect(() => {
    let created = null
    let cancelled = false
    const mount = mountRef.current
    // La API reemplaza este elemento por un iframe; así React no pierde el suyo.
    const target = document.createElement('div')
    mount.append(target)

    loadApi().then(
      (YT) => {
        if (cancelled) return
        created = new YT.Player(target, {
          width: '100%',
          height: '100%',
          playerVars: {
            // La barra es propia: Controls.jsx.
            controls: 0,
            disablekb: 1,
            fs: 0,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: () => !cancelled && setPlayer(created),
            onStateChange: (event) => handlers.current.onState?.(event.data),
            onError: (event) => handlers.current.onError?.(event.data),
            onAutoplayBlocked: () => handlers.current.onBlocked?.(),
          },
        })
      },
      () => !cancelled && setFailed(true),
    )

    return () => {
      cancelled = true
      created?.destroy?.()
      mount.replaceChildren()
      setPlayer(null)
    }
  }, [])

  return { mountRef, player, failed }
}
