import { useEffect, useRef, useState } from 'react'
import { useCalls } from '../hooks/useCalls.js'
import { useCamera } from '../hooks/useCamera.js'
import { gsap, isCalm, useGSAP } from '../lib/motion.js'
import Cameras from './Cameras.jsx'
import Challenges from './Challenges.jsx'
import Game from './Game.jsx'
import Icon from './Icon.jsx'
import { GuestPlayer, HostPlayer } from './Player.jsx'
import Queue from './Queue.jsx'
import Roulette from './Roulette.jsx'

const NOTICE_MS = 6000
const COPIED = 'Enlace copiado'

function Invite({ code }) {
  const [label, setLabel] = useState('Copiar enlace')

  const copy = async () => {
    try {
      const { origin, pathname } = window.location
      await navigator.clipboard.writeText(`${origin}${pathname}#${code}`)
      setLabel(COPIED)
    } catch {
      setLabel('Comparte el código')
    }
    setTimeout(() => setLabel('Copiar enlace'), 2500)
  }

  return (
    <div className="invite">
      <span>Sala <strong>{code}</strong></span>
      <button className="button" onClick={copy}>
        <Icon name={label === COPIED ? 'check' : 'copy'} />{label}
      </button>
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

function Notice({ notice }) {
  const ref = useRef(null)
  const isFault = Boolean(notice?.playerId)

  useGSAP(() => {
    if (!notice || isCalm()) return
    gsap.fromTo(ref.current, { scale: isFault ? 0.6 : 0.9, rotation: isFault ? -3 : 0 },
      { scale: 1, rotation: 0, duration: 0.55, ease: isFault ? 'back.out(3)' : 'back.out(1.5)' })
  }, [notice?.id])

  return (
    <p ref={ref} className={`notice ${isFault ? 'notice-fault' : ''}`} role="status">
      {notice?.text}
    </p>
  )
}

export default function Room({ game }) {
  const { room, item, isHost, myId, playback } = game
  const camera = useCamera()
  const streams = useCalls({
    peer: game.peer, inbox: game.inbox, myId, players: room.players, stream: camera.stream,
  })
  const me = room.players.find((player) => player.id === myId)
  const notice = useNotice(room.notice)
  const spin = room.spins[0] ?? null
  const alive = room.game.phase === 'playing' && me?.lives > 0
  const running = (isHost ? room.status : playback?.status) === 'playing'
  const waiting = room.players.filter((player) => !player.ready).length

  return (
    <div className="room">
      <header>
        <Invite code={game.code} />
        <button className="link-button" onClick={game.leave}>
          <Icon name="exit" />{isHost ? 'Cerrar sala' : 'Salir'}
        </button>
      </header>

      <main>
        <div className={`stage ${spin ? 'stage-held' : ''}`}>
          {isHost && (
            <HostPlayer item={item} held={Boolean(spin)} onStatus={game.setStatus} onEnded={game.next}
              onError={game.reportError} setClock={game.setClock} />
          )}
          {!isHost && me?.ready && <GuestPlayer playback={playback} onError={game.reportError} />}
          {!isHost && !me?.ready && (
            <div className="curtain">
              <p>Pon cara seria. Al continuar, los videos sonarán en este dispositivo.</p>
              <button className="button button-main" onClick={game.ready}>
                <Icon name="check" />Estoy listo</button>
            </div>
          )}
          {spin && (
            <Roulette key={spin.id} spin={spin} myId={myId} isHost={isHost}
              onSpin={game.spin} onFinish={game.finishSpin} />
          )}
          {!spin && (isHost || me?.ready) && !item && (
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
              disabled={Boolean(spin) || (!item && room.queue.length === 0)}>
              <Icon name={!item ? 'play' : room.queue.length > 0 ? 'next' : 'stop'} />
              {!item ? 'Reproducir' : room.queue.length > 0 ? 'Siguiente video' : 'Terminar video'}
            </button>
            <p>
              {spin ? 'El video sigue al terminar el reto.' : waiting > 0
                ? `${waiting === 1 ? 'Falta 1 jugador' : `Faltan ${waiting} jugadores`} por estar listo${waiting === 1 ? '' : 's'}.`
                : item ? 'Pausa o adelanta desde el video; los demás te siguen.' : ''}
            </p>
          </div>
        )}
        <Notice notice={notice} />
        <Game room={room} item={item} isHost={isHost}
          onStart={game.startGame} onCancel={game.cancelGame} onSettings={game.changeSettings} />
        <Queue queue={room.queue} isHost={isHost} onAdd={game.addVideo} onRemove={game.removeVideo} />
        {room.settings.roulette && (
          <Challenges room={room} isHost={isHost} onAdd={game.addChallenge} onRemove={game.removeChallenge} />
        )}
      </main>

      <aside>
        <Cameras players={room.players} myId={myId} streams={streams} camera={camera}
          inGame={room.game.phase !== 'waiting'} lives={room.game.lives} notice={notice}
          detector={{
            counting: Boolean(alive && item && running && !spin),
            locked: alive,
            onDetecting: game.setDetecting,
            onFault: game.reportFault,
          }} />
      </aside>
    </div>
  )
}
