import { useEffect, useRef } from 'react'
import { Video } from './Cameras.jsx'
import Icon from './Icon.jsx'

/** Se mueve con la voz, para comprobar que el micrófono sirve. */
function MicLevel({ stream }) {
  const bar = useRef(null)

  useEffect(() => {
    const context = new AudioContext()
    const analyser = context.createAnalyser()
    const samples = new Float32Array(analyser.fftSize)
    context.createMediaStreamSource(stream).connect(analyser)
    context.resume().catch(() => {})
    let shown = 0
    let frame = requestAnimationFrame(function draw() {
      analyser.getFloatTimeDomainData(samples)
      const volume = Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length)
      // Sube de golpe y baja despacio, para que se alcance a ver.
      shown = Math.max(Math.min(1, volume * 6), shown * 0.92)
      bar.current.style.transform = `scaleX(${shown})`
      frame = requestAnimationFrame(draw)
    })
    return () => {
      cancelAnimationFrame(frame)
      context.close()
    }
  }, [stream])

  return <div className="meter" aria-hidden="true"><i ref={bar} /></div>
}

function Select({ label, options, value, onChange, disabled }) {
  return (
    <label>
      {label}
      <select value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)}>
        {!options.some(({ id }) => id === value) && <option value={value}>En uso</option>}
        {options.map(({ id, label: name }) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  )
}

/** Elegir y probar la cámara y el micrófono propios. `locked` es a media partida. */
export default function Devices({ camera, locked }) {
  const { stream, asking, muted, devices } = camera
  const problem = <p className="form-message" role="status">{camera.problem}</p>

  if (!stream) {
    return (
      <div className="devices">
        <p>Actívalos para elegir cuál usar y probarlos.</p>
        <div className="device-actions">
          <button className="button button-main" onClick={camera.turnOn} disabled={asking}>
            <Icon name="camera" />
            {asking ? 'Esperando tu permiso…' : 'Activar cámara y micrófono'}
          </button>
        </div>
        {problem}
      </div>
    )
  }

  return (
    <div className="devices">
      <div className="camera"><Video stream={stream} own /></div>
      <div>
        <Select label="Cámara" options={devices.video} value={camera.videoId}
          disabled={asking || locked} onChange={(id) => camera.choose('video', id)} />
        <p className="empty">
          {locked ? 'Podrás cambiarla al terminar la partida.' : 'Si la cambias, calibra otra vez tu cara seria.'}
        </p>
      </div>
      <div>
        <Select label="Micrófono" options={devices.audio} value={camera.audioId}
          disabled={asking} onChange={(id) => camera.choose('audio', id)} />
        <MicLevel stream={stream} />
        <p className="empty">
          {muted ? 'Está silenciado: nadie te oye.' : 'Habla: si la barra se mueve, te oyen.'}
        </p>
      </div>
      <div className="device-actions">
        <button className="button" onClick={camera.toggleMute}>
          <Icon name={muted ? 'mic-off' : 'mic'} />
          {muted ? 'Activar micrófono' : 'Silenciar micrófono'}
        </button>
        {!locked && (
          <button className="link-button" onClick={() => camera.turnOff()}>Apagar cámara y micrófono</button>
        )}
      </div>
      {problem}
    </div>
  )
}
