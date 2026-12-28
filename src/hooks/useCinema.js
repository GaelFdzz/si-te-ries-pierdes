import { useEffect, useRef, useState } from 'react'

/**
 * Pantalla completa de toda la sala, con las caras. En el iPhone el navegador
 * no la permite: ahí solo se quita lo demás y se llena la ventana.
 */
export function useCinema() {
  const ref = useRef(null)
  const [on, setOn] = useState(false)

  useEffect(() => {
    // También se sale con Escape o con el gesto del celular.
    const sync = () => !document.fullscreenElement && setOn(false)
    const onKey = (event) => event.key === 'Escape' && sync()
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const toggle = () => {
    if (on) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
      setOn(false)
      return
    }
    setOn(true)
    ref.current.requestFullscreen?.()?.catch(() => {})
  }

  return { ref, on, toggle }
}
