import { useId } from 'react'
import { LIVES_OPTIONS } from '../lib/settings.js'

const TRIGGERS = [['out', 'Al quedar fuera'], ['life', 'En cada vida perdida']]
const AUTHORS = [['all', 'Todos'], ['host', 'Solo el anfitrión']]

function Choice({ legend, options, value, onChange }) {
  const name = useId()
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      <div>
        {options.map(([option, label]) => (
          <label key={option}>
            <input type="radio" className="sr-only" name={name} checked={option === value}
              onChange={() => onChange(option)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Opciones de la partida. `onChange` recibe solo lo que cambió. */
export default function Settings({ settings, onChange }) {
  return (
    <div className="settings">
      <Choice legend="Vidas de cada jugador" value={settings.lives}
        options={LIVES_OPTIONS.map((n) => [n, n])} onChange={(lives) => onChange({ lives })} />
      <label className="switch">
        <input type="checkbox" role="switch" className="sr-only" checked={settings.roulette}
          onChange={(event) => onChange({ roulette: event.target.checked })} />
        <i aria-hidden="true" />
        <span>
          Ruleta de retos
          <small>Quien pierde gira la ruleta y cumple lo que toque.</small>
        </span>
      </label>
      {settings.roulette && (
        <>
          <Choice legend="Cuándo gira" value={settings.trigger} options={TRIGGERS}
            onChange={(trigger) => onChange({ trigger })} />
          <Choice legend="Quién agrega retos" value={settings.authors} options={AUTHORS}
            onChange={(authors) => onChange({ authors })} />
        </>
      )}
    </div>
  )
}

export function summaryOf({ lives, roulette, trigger }) {
  const base = lives === 1 ? '1 vida por jugador.' : `${lives} vidas por jugador.`
  if (!roulette) return base
  return `${base} Ruleta ${trigger === 'life' ? 'en cada vida perdida' : 'al quedar fuera'}.`
}
