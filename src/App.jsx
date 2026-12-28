import Lobby from './components/Lobby.jsx'
import Room from './components/Room.jsx'
import { useRoom } from './hooks/useRoom.js'

export default function App() {
  const game = useRoom()
  if (game.phase === 'room') return <Room game={game} />
  return (
    <Lobby connecting={game.phase === 'connecting'} error={game.error}
      onCreate={game.createRoom} onJoin={game.joinRoom} />
  )
}
