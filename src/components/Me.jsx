import Detector from './Detector.jsx'
import Icon from './Icon.jsx'
import { PrivacyLink } from './LegalLinks.jsx'

/** Lo que cada quien hace para poder jugar y, ya listo, sus propios controles. */
export default function Me({ me, camera, detector }) {
  const steps = [
    !me.isHost && ['Pulsa Estoy listo', me.ready],
    ['Activa tu cámara', Boolean(camera.stream)],
    ['Calibra tu cara seria', me.detecting],
  ].filter(Boolean)
  const done = steps.every(([, isDone]) => isDone)
  const current = steps.findIndex(([, isDone]) => !isDone)

  return (
    <section className="me">
      <h2>{done ? 'Tu cara' : 'Prepárate para jugar'}</h2>
      {!done && (
        <ol className="steps">
          {steps.map(([text, isDone], i) => (
            <li key={text} className={isDone ? 'step-done' : ''} aria-current={i === current ? 'step' : undefined}>
              <i>{isDone ? <Icon name="check" /> : i + 1}</i>
              {text}
              {isDone && <span className="sr-only"> (hecho)</span>}
            </li>
          ))}
        </ol>
      )}
      {!camera.stream && (
        <>
          <button className={`button ${me.ready ? 'button-main' : ''}`} onClick={camera.turnOn} disabled={camera.asking}>
            <Icon name="camera" />
            {camera.asking ? 'Esperando tu permiso…' : 'Activar cámara y micrófono'}
          </button>
          <p className="empty">
            Solo te ven y oyen en esta sala, y el juego no graba nada. <PrivacyLink />
          </p>
          <p className="empty">Sin cámara puedes mirar, pero no jugar.</p>
        </>
      )}
      <p className="form-message" role="status">{camera.problem}</p>
      {camera.stream && (
        <>
          {/* Otra cámara ve la cara distinto, así que hay que calibrar de nuevo. */}
          <Detector key={camera.stream.getVideoTracks()[0]?.id} stream={camera.stream} {...detector} />
          <button className="button" onClick={camera.toggleMute}>
            <Icon name={camera.muted ? 'mic-off' : 'mic'} />
            {camera.muted ? 'Activar micrófono' : 'Silenciar micrófono'}
          </button>
          {camera.muted && <p className="empty">Nadie te oye.</p>}
        </>
      )}
    </section>
  )
}
