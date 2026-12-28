const KEY = 'si-te-ries:dispositivos'

const VIDEO = { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } }
const AUDIO = { echoCancellation: true, noiseSuppression: true, autoGainControl: true }

/** Tamaño moderado: cada jugador envía su video a todos los demás. */
export const videoOf = (deviceId) =>
  deviceId ? { ...VIDEO, deviceId } : { ...VIDEO, facingMode: 'user' }

export const audioOf = (deviceId) => (deviceId ? { ...AUDIO, deviceId } : AUDIO)

/** Cámaras y micrófonos para elegir. Sin permiso, el navegador no dice sus nombres. */
export function groupDevices(devices) {
  const list = (kind, fallback) =>
    devices
      // Windows repite el micrófono de llamadas con este nombre.
      .filter((d) => d.kind === kind && d.deviceId && d.deviceId !== 'communications')
      .map((d, i) => ({ id: d.deviceId, label: d.label || `${fallback} ${i + 1}` }))
  return { video: list('videoinput', 'Cámara'), audio: list('audioinput', 'Micrófono') }
}

/** Lo último que se eligió en este navegador: `{ video, audio }`. */
export function savedDevices() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {}
  } catch {
    return {}
  }
}

export function saveDevice(kind, id) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...savedDevices(), [kind]: id }))
  } catch {
    // Sin almacenamiento, solo dura mientras siga abierta la página.
  }
}
