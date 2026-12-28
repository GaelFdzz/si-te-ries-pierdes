import { canPlay, isAlive, LIVES, MIN_PLAYERS } from '../lib/game.js'
import Face from './Face.jsx'

export function Lives({ count }) {
  return (
    <span className="lives" role="img" aria-label={`${count} de ${LIVES} vidas`}>
      {Array.from({ length: LIVES }, (_, i) => (
        <span key={i} className={i < count ? '' : 'life-lost'}><Face /></span>
      ))}
    </span>
  )
}

/** Estado de la partida para todos; solo el anfitrión la empieza o la termina. */
export default function Game({ room, item, isHost, onStart, onCancel }) {
  const { phase, winner } = room.game
  const able = room.players.filter(canPlay).length
  const start = (
    <button className={`button ${phase === 'over' ? 'button-main' : ''}`}
      onClick={onStart} disabled={able < MIN_PLAYERS}>
      {phase === 'over' ? 'Nueva partida' : 'Empezar partida'}
    </button>
  )
  const missing = able < MIN_PLAYERS && (
    <p>Para jugar, al menos {MIN_PLAYERS} personas deben estar listas y calibrar su cara seria.</p>
  )

  if (phase === 'playing') {
    const alive = room.players.filter(isAlive).length
    return (
      <div className="game">
        <p>
          Partida en curso, quedan {alive} con vidas.
          {!item && ' Las risas cuentan cuando suena un video.'}
        </p>
        {isHost && <button className="link-button" onClick={onCancel}>Cancelar partida</button>}
      </div>
    )
  }
  if (phase === 'over') {
    return (
      <div className="game result" role="status">
        <Face />
        <div>
          <h2>{winner ? `Ganó ${winner.name}` : 'Nadie ganó'}</h2>
          <p>{winner ? 'Nadie más conservó la cara seria.' : 'Todos salieron de la partida.'}</p>
        </div>
        {isHost && start}
        {isHost && missing}
      </div>
    )
  }
  return (
    <div className="game">
      {isHost && start}
      {isHost ? missing : <p>El anfitrión empieza la partida cuando todos estén listos.</p>}
    </div>
  )
}
