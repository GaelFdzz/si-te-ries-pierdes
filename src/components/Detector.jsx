import { useEffect, useState } from 'react'
import { useLaughDetector } from '../hooks/useLaughDetector.js'
import { AWAY_MS, CALIBRATION_MS } from '../lib/laugh.js'
import Icon from './Icon.jsx'

const EVENTS = { laugh: 'Te reíste', away: 'Saliste de cámara demasiado tiempo' }

function messageFor({ status, state }, last) {
  if (status === 'loading') return 'Cargando el detector…'
  if (status === 'failed') return 'No cargó el detector. Revisa tu internet e inténtalo de nuevo.'
  if (status === 'off') return 'Calibra con cara seria para que el detector sepa cuándo te ríes.'
  if (!state) return 'Preparando la cámara…'
  if (state.phase === 'calibrating') {
    if (state.away) return 'No se ve tu cara. Ponte frente a la cámara.'
    const left = Math.ceil((CALIBRATION_MS - state.elapsed) / 1000)
    return `${state.retry ? 'Estabas sonriendo. ' : ''}Mantén la cara seria: ${left}`
  }
  if (state.protection > 0) return EVENTS[last]
  if (state.away) {
    return `No se ve tu cara. Vuelve en ${Math.ceil((AWAY_MS - state.missing) / 1000)}`
  }
  return state.level >= 1 ? '¡Te estás riendo!' : 'Cara seria'
}

/** Va aparte para que sus cambios, 10 por segundo, no redibujen toda la sala. */
export default function Detector({ stream, counting, locked, onDetecting, onFault }) {
  const [last, setLast] = useState(null)
  const detector = useLaughDetector(stream, counting, (event) => {
    setLast(event)
    if (counting) onFault(event)
  })
  const { status, state, calibrate } = detector
  const watching = state?.phase === 'watching'

  useEffect(() => {
    if (!watching) return
    onDetecting(true)
    return () => onDetecting(false)
  }, [watching, onDetecting])

  const level = watching ? Math.min(1, Math.max(0, state.level)) : 0

  return (
    <div className="detector">
      <p role="status">{messageFor(detector, last)}</p>
      {watching && (
        <div className={`meter ${level >= 1 ? 'meter-full' : ''}`} role="img"
          aria-label="Qué tan cerca estás de reírte">
          <i style={{ transform: `scaleX(${level})` }} />
        </div>
      )}
      {!(watching && locked) && (
        <button className={watching ? 'link-button' : 'button button-main'} onClick={calibrate}
          disabled={locked || status === 'loading' || state?.phase === 'calibrating'}>
          <Icon name="calibrate" />
          {watching ? 'Calibrar de nuevo' : 'Calibrar cara seria'}
        </button>
      )}
    </div>
  )
}
