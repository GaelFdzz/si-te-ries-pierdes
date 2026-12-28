import { useCallback, useEffect, useRef, useState } from 'react'
import { readFace, rearm, startCalibration, step } from '../lib/laugh.js'

const INTERVAL_MS = 100
const MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

let loading = null

// Se descarga solo cuando alguien va a calibrar, y se reutiliza después.
function loadLandmarker() {
  loading ??= (async () => {
    const [{ FaceLandmarker }, loader, binary] = await Promise.all([
      import('@mediapipe/tasks-vision'),
      import('@mediapipe/tasks-vision/vision_wasm_internal.js?url'),
      import('@mediapipe/tasks-vision/vision_wasm_internal.wasm?url'),
    ])
    const fileset = { wasmLoaderPath: loader.default, wasmBinaryPath: binary.default }
    const create = (delegate) =>
      FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL, delegate },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: true,
      })
    return create('GPU').catch(() => create('CPU'))
  })()
  loading.catch(() => { loading = null })
  return loading
}

/**
 * Vigila la cara en `stream`, sin que el video salga del dispositivo.
 * `onEvent` recibe 'laugh' o 'away'. `counting` indica que las faltas cuentan.
 */
export function useLaughDetector(stream, counting, onEvent) {
  const [status, setStatus] = useState('off') // off, loading, on, failed
  const [state, setState] = useState(null)
  const latest = useRef(null)
  const handler = useRef(onEvent)

  useEffect(() => {
    handler.current = onEvent
  })

  useEffect(() => {
    if (counting) latest.current = rearm(latest.current)
  }, [counting])

  useEffect(() => {
    if (status !== 'on') return
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.srcObject = stream
    video.play().catch(() => {})
    let landmarker = null
    loadLandmarker().then((loaded) => { landmarker = loaded })

    const timer = setInterval(() => {
      if (!landmarker || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return
      const now = performance.now()
      const [shapes] = landmarker.detectForVideo(video, now).faceBlendshapes
      latest.current = step(latest.current ?? startCalibration(now), shapes ? readFace(shapes.categories) : null, now)
      setState(latest.current)
      if (latest.current.event) handler.current?.(latest.current.event)
    }, INTERVAL_MS)

    return () => {
      clearInterval(timer)
      video.srcObject = null
    }
  }, [status, stream])

  const calibrate = useCallback(async () => {
    latest.current = null
    setState(null)
    setStatus((current) => (current === 'on' ? current : 'loading'))
    try {
      await loadLandmarker()
      setStatus('on')
    } catch {
      setStatus('failed')
    }
  }, [])

  return { status, state, calibrate }
}
