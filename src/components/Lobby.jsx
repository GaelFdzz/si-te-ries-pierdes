import { useState } from 'react'
import { CODE_LENGTH, normalizeCode } from '../lib/code.js'
import { cleanName, NAME_MAX } from '../lib/messages.js'
import LobbyFace from './LobbyFace.jsx'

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
  const [tempted, setTempted] = useState(false)
  const temptation = {
    onPointerEnter: () => setTempted(true),
    onPointerLeave: () => setTempted(false),
    onFocus: () => setTempted(true),
    onBlur: () => setTempted(false),
  }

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
      <LobbyFace tempted={tempted} problem={message} />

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
        <button className={`button ${invited ? 'button-main' : ''}`} disabled={connecting}
          {...temptation}>
          Entrar a la sala
        </button>
        <button type="button" className={`button ${invited ? '' : 'button-main'}`}
          disabled={connecting} onClick={() => start(onCreate)} {...temptation}>
          Crear una sala nueva
        </button>
        <p className="form-message" role="status">{connecting ? 'Conectando…' : message}</p>
      </form>
    </main>
  )
}
