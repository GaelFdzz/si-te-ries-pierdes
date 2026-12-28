import { useEffect, useState } from 'react'

const KEY = 'si-te-ries:volumen'

function saved() {
  try {
    const value = Number(localStorage.getItem(KEY) ?? 100)
    return value >= 0 && value <= 100 ? value : 100
  } catch {
    return 100
  }
}

/** Volumen del video en este dispositivo; no cambia el de los demás. */
export function useVolume(player) {
  const [volume, setVolume] = useState(saved)
  const [muted, setMuted] = useState(false)
  const silent = muted || volume === 0

  useEffect(() => {
    if (!player) return
    player.setVolume(volume)
    if (silent) player.mute()
    else player.unMute()
  }, [player, volume, silent])

  const change = (value) => {
    setVolume(value)
    setMuted(false)
    try {
      localStorage.setItem(KEY, value)
    } catch {
      // Sin almacenamiento, solo dura mientras siga abierta la página.
    }
  }
  const toggle = () => {
    if (volume === 0) change(50)
    else setMuted(!muted)
  }

  return { level: silent ? 0 : volume, silent, change, toggle }
}
