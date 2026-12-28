import { useEffect, useState } from 'react'
import { useCalls } from '../hooks/useCalls.js'
import { useCamera } from '../hooks/useCamera.js'
import Cameras from './Cameras.jsx'
import Game from './Game.jsx'
import { GuestPlayer, HostPlayer } from './Player.jsx'
import Queue from './Queue.jsx'

const NOTICE_MS = 6000

function Invite({ code }) {
  const [label, setLabel] = useState('Copiar enlace')

  const copy = async () => {
    try {
      const { origin, pathname } = window.location
      await navigator.clipboard.writeText(`${origin}${pathname}#${code}`)
      setLabel('Enlace copiado')
    } catch {
      setLabel('Comparte el código')
    }
    setTimeout(() => setLabel('Copiar enlace'), 2500)
  }

  return (
    <div className="invite">
      <span>Sala <strong>{code}</strong></span>
      <button className="button" onClick={copy}>{label}</button>
    </div>
  )
}

/** El último aviso, mientras debe estar a la vista. */
function useNotice(notice) {
  // Quien entra tarde no ve avisos de antes de llegar.
  const [hidden, setHidden] = useState(notice?.id ?? null)

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setHidden(notice.id), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice?.id])

  return notice && notice.id !== hidden ? notice : null
}

export default function Room({ game }) {
  const { room, item, isHost, myId, playback } = game
  const camera = useCamera()
  const streams = useCalls({
    peer: game.peer, inbox: game.inbox, myId, players: room.players, stream: camera.stream,
  })
  const me = room.players.find((player) => player.id === myId)
  const notice = useNotice(room.notice)
  const caught = notice?.playerId ?? null
  const alive = room.game.phase === 'playing' && me?.lives > 0
  const running = (isHost ? room.status : playback?.status) === 'playing'
  const waiting = room.players.filter((player) => !player.ready).length

  return (
    <div className="room">
      <header>
        <Invite code={game.code} />
        <button className="link-button" onClick={game.leave}>
          {isHost ? 'Cerrar sala' : 'Salir'}
        </button>
      </header>

      <main>
        <div className="stage">
          {isHost && (
            <HostPlayer item={item} onStatus={game.setStatus} onEnded={game.next}
              onError={game.reportError} setClock={game.setClock} />
          )}
          {!isHost && me?.ready && <GuestPlayer playback={playback} onError={game.reportError} />}
          {!isHost && !me?.ready && (
            <div className="curtain">
              <p>Pon cara seria. Al continuar, los videos sonarán en este dispositivo.</p>
              <button className="button button-main" onClick={game.ready}>Estoy listo</button>
            </div>
          )}
          {(isHost || me?.ready) && !item && (
            <div className="curtain">
              <p>
                {room.queue.length === 0
                  ? 'Agrega un video a la cola para empezar.'
                  : isHost ? 'Todo listo para empezar.' : 'El anfitrión está por empezar.'}
              </p>
            </div>
          )}
        </div>

        {isHost && (
          <div className="controls">
            <button className="button button-main" onClick={game.next}
              disabled={!item && room.queue.length === 0}>
              {!item ? 'Reproducir' : room.queue.length > 0 ? 'Siguiente video' : 'Terminar video'}
            </button>
            <p>
              {waiting > 0
                ? `${waiting === 1 ? 'Falta 1 jugador' : `Faltan ${waiting} jugadores`} por estar listo${waiting === 1 ? '' : 's'}.`
                : item ? 'Pausa o adelanta desde el video; los demás te siguen.' : ''}
            </p>
          </div>
        )}
        <p className={`notice ${caught ? 'notice-fault' : ''}`} role="status">{notice?.text}</p>
        <Game room={room} item={item} isHost={isHost}
          onStart={game.startGame} onCancel={game.cancelGame} />
        <Queue queue={room.queue} isHost={isHost} onAdd={game.addVideo} onRemove={game.removeVideo} />
      </main>

      <aside>
        <Cameras players={room.players} myId={myId} streams={streams} camera={camera}
          inGame={room.game.phase !== 'waiting'} caught={caught}
          detector={{
            counting: Boolean(alive && item && running),
            locked: alive,
            onDetecting: game.setDetecting,
            onFault: game.reportFault,
          }} />
      </aside>
    </div>
  )
}
