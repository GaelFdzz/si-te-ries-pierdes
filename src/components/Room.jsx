import { useEffect, useState } from 'react'
import { useCalls } from '../hooks/useCalls.js'
import { useCamera } from '../hooks/useCamera.js'
import Cameras from './Cameras.jsx'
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

function Notice({ notice }) {
  // Quien entra tarde no ve avisos de antes de llegar.
  const [hidden, setHidden] = useState(notice?.id ?? null)

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setHidden(notice.id), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice?.id])

  const text = notice && notice.id !== hidden ? String(notice.text) : ''
  return <p className="notice" role="status">{text}</p>
}

export default function Room({ game }) {
  const { room, item, isHost, myId, playback } = game
  const camera = useCamera()
  const streams = useCalls({
    peer: game.peer, inbox: game.inbox, myId, players: room.players, stream: camera.stream,
  })
  const me = room.players.find((player) => player.id === myId)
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
        <Notice notice={room.notice} />
        <Queue queue={room.queue} isHost={isHost} onAdd={game.addVideo} onRemove={game.removeVideo} />
      </main>

      <aside>
        <Cameras players={room.players} myId={myId} streams={streams} camera={camera} />
      </aside>
    </div>
  )
}
