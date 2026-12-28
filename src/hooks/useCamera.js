import { useCallback, useEffect, useRef, useState } from 'react'

const CONSTRAINTS = {
  // Tamaño moderado: cada jugador envía su video a todos los demás.
  video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } },
  audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
}

const PROBLEMS = {
  NotAllowedError: 'El navegador no tiene permiso. Permite la cámara y el micrófono en los ajustes del sitio e inténtalo de nuevo.',
  NotFoundError: 'No se encontró una cámara y un micrófono en este dispositivo.',
  NotReadableError: 'Otra aplicación está usando la cámara o el micrófono. Ciérrala e inténtalo de nuevo.',
}
const UNKNOWN = 'No se pudo encender la cámara. Inténtalo de nuevo.'
const INSECURE = 'La cámara solo funciona si la página se abre con HTTPS.'
const UNPLUGGED = 'Se desconectó la cámara o el micrófono.'

const stop = (stream) => stream?.getTracks().forEach((track) => track.stop())

/** Cámara y micrófono propios. Se apagan al salir de la sala. */
export function useCamera() {
  const [stream, setStream] = useState(null)
  const [asking, setAsking] = useState(false)
  const [problem, setProblem] = useState(null)
  const [muted, setMuted] = useState(false)
  const mounted = useRef(false)
  const active = useRef(null)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      stop(active.current)
      active.current = null
    }
  }, [])

  // Con la pista desactivada se envía silencio, sin cortar las llamadas.
  useEffect(() => {
    for (const track of stream?.getAudioTracks() ?? []) track.enabled = !muted
  }, [stream, muted])

  const toggleMute = useCallback(() => setMuted((value) => !value), [])

  const turnOn = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return setProblem(INSECURE)
    setAsking(true)
    setProblem(null)
    try {
      const media = await navigator.mediaDevices.getUserMedia(CONSTRAINTS)
      // Pudo salir de la sala mientras decidía si dar permiso.
      if (!mounted.current) return stop(media)
      for (const track of media.getTracks()) {
        track.addEventListener('ended', () => {
          stop(media)
          active.current = null
          setStream(null)
          setProblem(UNPLUGGED)
        })
      }
      active.current = media
      setStream(media)
    } catch (error) {
      setProblem(PROBLEMS[error.name] ?? UNKNOWN)
    } finally {
      setAsking(false)
    }
  }, [])

  return { stream, asking, problem, muted, turnOn, toggleMute }
}
