import { useCallback, useEffect, useRef, useState } from 'react'
import { audioOf, groupDevices, savedDevices, saveDevice, videoOf } from '../lib/devices.js'

const PROBLEMS = {
  NotAllowedError: 'El navegador no tiene permiso. Permite la cámara y el micrófono en los ajustes del sitio e inténtalo de nuevo.',
  NotFoundError: 'No se encontró una cámara y un micrófono en este dispositivo.',
  NotReadableError: 'Otra aplicación está usando la cámara o el micrófono. Ciérrala e inténtalo de nuevo.',
}
const UNKNOWN = 'No se pudo encender la cámara. Inténtalo de nuevo.'
const INSECURE = 'La cámara solo funciona si la página se abre con HTTPS.'
const UNPLUGGED = 'Se desconectó la cámara o el micrófono.'

const GONE = 'Ese dispositivo ya no está conectado. Elige otro.'
const NO_DEVICES = { video: [], audio: [] }

const stop = (stream) => stream?.getTracks().forEach((track) => track.stop())

/** Pide un solo tipo de dispositivo y devuelve su pista. */
async function openTrack(kind, id) {
  const deviceId = { exact: id }
  const media = await navigator.mediaDevices.getUserMedia(
    kind === 'video' ? { video: videoOf(deviceId) } : { audio: audioOf(deviceId) },
  )
  return media.getTracks()[0]
}

/** Cámara y micrófono propios. Se apagan al salir de la sala. */
export function useCamera() {
  const [stream, setStream] = useState(null)
  const [asking, setAsking] = useState(false)
  const [problem, setProblem] = useState(null)
  const [muted, setMuted] = useState(false)
  const [devices, setDevices] = useState(NO_DEVICES)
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

  // La lista se conoce al dar permiso, y cambia al conectar o quitar algo.
  useEffect(() => {
    if (!stream) return
    let current = true
    const refresh = async () => {
      const list = await navigator.mediaDevices.enumerateDevices().catch(() => [])
      if (current) setDevices(groupDevices(list))
    }
    refresh()
    navigator.mediaDevices.addEventListener('devicechange', refresh)
    return () => {
      current = false
      navigator.mediaDevices.removeEventListener('devicechange', refresh)
    }
  }, [stream])

  const toggleMute = useCallback(() => setMuted((value) => !value), [])

  const turnOff = useCallback((reason = null) => {
    stop(active.current)
    active.current = null
    setStream(null)
    setProblem(reason)
  }, [])

  /** Usa `media` y vigila que no se desconecte. */
  const use = useCallback((media) => {
    active.current = media
    setStream(media)
    for (const track of media.getTracks()) {
      track.onended = () => active.current?.getTracks().includes(track) && turnOff(UNPLUGGED)
    }
  }, [turnOff])

  const turnOn = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return setProblem(INSECURE)
    setAsking(true)
    setProblem(null)
    try {
      const saved = savedDevices()
      const media = await navigator.mediaDevices.getUserMedia({
        video: videoOf(saved.video && { ideal: saved.video }),
        audio: audioOf(saved.audio && { ideal: saved.audio }),
      })
      // Pudo salir de la sala mientras decidía si dar permiso.
      if (!mounted.current) return stop(media)
      use(media)
    } catch (error) {
      setProblem(PROBLEMS[error.name] ?? UNKNOWN)
    } finally {
      setAsking(false)
    }
  }, [use])

  /** Cambia solo la cámara ('video') o solo el micrófono ('audio'). */
  const choose = useCallback(async (kind, id) => {
    const before = active.current
    const old = before?.getTracks().find((track) => track.kind === kind)
    if (!old) return
    setAsking(true)
    setProblem(null)
    let released = false
    try {
      const track = await openTrack(kind, id).catch((error) => {
        // Muchos celulares no abren dos cámaras a la vez: se suelta la anterior.
        if (kind !== 'video' || !['NotReadableError', 'AbortError'].includes(error.name)) throw error
        released = true
        old.stop()
        return openTrack(kind, id)
      })
      // Pudo salir, o desconectarse lo demás, mientras se abría.
      if (!mounted.current || active.current !== before) return track.stop()
      track.enabled = old.enabled
      old.stop()
      use(new MediaStream([...before.getTracks().filter((other) => other !== old), track]))
      saveDevice(kind, id)
    } catch (error) {
      const reason = ['NotFoundError', 'OverconstrainedError'].includes(error.name)
        ? GONE : PROBLEMS[error.name] ?? UNKNOWN
      if (released && active.current === before) turnOff(reason)
      else setProblem(reason)
    } finally {
      setAsking(false)
    }
  }, [use, turnOff])

  const idOf = (kind) => stream?.getTracks().find((t) => t.kind === kind)?.getSettings().deviceId ?? ''

  return {
    stream, asking, problem, muted, devices, turnOn, turnOff, toggleMute, choose,
    videoId: idOf('video'),
    audioId: idOf('audio'),
  }
}
