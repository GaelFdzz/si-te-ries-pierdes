import Face from './Face.jsx'

export default function PlayerList({ players, myId }) {
  return (
    <section>
      <h2>Jugadores</h2>
      <ul className="players">
        {players.map((player) => (
          <li key={player.id}>
            <Face mood={player.ready ? 'serious' : 'waiting'} />
            <span className="player-name">
              {player.name}
              {player.id === myId && ' (tú)'}
            </span>
            <span className="player-status">
              {player.isHost ? 'Anfitrión' : player.ready ? 'Listo' : 'Falta que esté listo'}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
