import { useState } from 'react'
import { MAX_CHALLENGES, MIN_CHALLENGES } from '../lib/roulette.js'
import { CHALLENGE_MAX, cleanChallenge } from '../lib/text.js'
import Icon from './Icon.jsx'
import PopIn from './PopIn.jsx'

export default function Challenges({ room, isHost, onAdd, onRemove }) {
  const [text, setText] = useState('')
  const { challenges, settings, game } = room
  const locked = game.phase === 'playing'
  const full = challenges.length >= MAX_CHALLENGES
  const canAdd = !locked && (isHost || settings.authors === 'all')

  const submit = (event) => {
    event.preventDefault()
    const clean = cleanChallenge(text)
    if (!clean || full) return
    onAdd(clean)
    setText('')
  }

  return (
    <section className="challenges">
      <h2>Retos de la ruleta</h2>
      {canAdd && (
        <form className="add-video" onSubmit={submit}>
          <input value={text} maxLength={CHALLENGE_MAX} aria-label="Reto nuevo"
            placeholder="Escribe un reto" onChange={(event) => setText(event.target.value)} />
          <button className="button" disabled={full}><Icon name="plus" />Agregar reto</button>
        </form>
      )}
      <p className="empty">
        {locked && 'Los retos se cambian entre partidas.'}
        {!locked && !canAdd && 'En esta sala, los retos los pone el anfitrión.'}
        {canAdd && full && `Ya hay ${MAX_CHALLENGES} retos, el máximo.`}
        {canAdd && challenges.length < MIN_CHALLENGES &&
          `La ruleta necesita al menos ${MIN_CHALLENGES} retos para girar.`}
      </p>
      <ul>
        {challenges.map((challenge) => (
          <PopIn key={challenge.id}>
            <span>
              {challenge.text}
              {challenge.by && <small> de {challenge.by}</small>}
            </span>
            {isHost && !locked && (
              <button className="link-button" onClick={() => onRemove(challenge.id)}
                aria-label={`Quitar el reto: ${challenge.text}`}>
                <Icon name="cross" />Quitar
              </button>
            )}
          </PopIn>
        ))}
      </ul>
    </section>
  )
}
