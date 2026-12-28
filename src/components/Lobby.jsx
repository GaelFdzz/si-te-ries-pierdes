import { useState } from 'react'
import { CODE_LENGTH, normalizeCode } from '../lib/code.js'
import { cleanName, NAME_MAX } from '../lib/messages.js'

const NAME_KEY = 'si-te-ries:nombre'

function savedName() {
  try {
    return localStorage.getItem(NAME_KEY) ?? ''
  } catch {
    return ''
  }
}

function saveName(name) {
  try {
    localStorage.setItem(NAME_KEY, name)
  } catch {
    // Sin almacenamiento solo habrá que volver a escribirlo.
  }
}

export default function Lobby({ connecting, error, onCreate, onJoin }) {
  const [name, setName] = useState(savedName)
  const [code, setCode] = useState(() => normalizeCode(window.location.hash))
  const [invited] = useState(() => normalizeCode(window.location.hash).length === CODE_LENGTH)
  const [problem, setProblem] = useState(null)

  const start = (action) => {
    const clean = cleanName(name)
    if (!clean) return setProblem('Escribe tu nombre para entrar.')
    setProblem(null)
    saveName(clean)
    action(clean)
  }

  const join = (event) => {
    event.preventDefault()
    if (code.length < CODE_LENGTH) return setProblem(`El código tiene ${CODE_LENGTH} caracteres.`)
    start((clean) => onJoin(clean, code))
  }

  const message = problem ?? error

  return (
    <main className="lobby">
      <div className="lobby-face">
        <div className="eyes" aria-hidden="true"><i /><i /></div>
        <h1>Si te ríes, pierdes</h1>
        <svg className="mouth" viewBox="0 0 400 90" aria-hidden="true">
          <path d="M20 30 Q200 30 380 30" />
        </svg>
      </div>

      <form className="lobby-form" onSubmit={join} noValidate>
        <p>Vean videos juntos y aguanten la risa. El último serio gana.</p>
        <label>
          Tu nombre
          <input value={name} maxLength={NAME_MAX} autoComplete="nickname"
            onChange={(event) => setName(event.target.value)} />
        </label>
        <label>
          Código de la sala
          <input className="code-input" value={code} autoComplete="off" autoCapitalize="characters"
            spellCheck="false" onChange={(event) => setCode(normalizeCode(event.target.value))} />
        </label>
        <button className={`button ${invited ? 'button-main' : ''}`} disabled={connecting}>
          Entrar a la sala
        </button>
        <button type="button" className={`button ${invited ? '' : 'button-main'}`}
          disabled={connecting} onClick={() => start(onCreate)}>
          Crear una sala nueva
        </button>
        <p className="form-message" role="status">{connecting ? 'Conectando…' : message}</p>
      </form>
    </main>
  )
}
