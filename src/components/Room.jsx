import { useEffect, useState } from 'react'
import { useCalls } from '../hooks/useCalls.js'
import { useCamera } from '../hooks/useCamera.js'
import { useCinema } from '../hooks/useCinema.js'
import Cameras from './Cameras.jsx'
import Challenges from './Challenges.jsx'
import Controls from './Controls.jsx'
import Devices from './Devices.jsx'
import Dialog from './Dialog.jsx'
import Game from './Game.jsx'
import Icon from './Icon.jsx'
import LegalLinks from './LegalLinks.jsx'
import Me from './Me.jsx'
import { GuestPlayer, HostPlayer } from './Player.jsx'
import Queue from './Queue.jsx'
import Roulette from './Roulette.jsx'
import Settings, { summaryOf } from './Settings.jsx'
import Tabs from './Tabs.jsx'

const NOTICE_MS = 6000
const COPIED = 'Enlace copiado'

function CopyLink({ code, main }) {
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
    <button className={`button ${main ? 'button-main' : ''}`} onClick={copy}>
      <Icon name={label === COPIED ? 'check' : 'copy'} /><span>{label}</span>
    </button>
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

/** Lo que se ve en la pantalla mientras no hay un video. */
function Curtain({ room, code, isHost, ready, onReady }) {
  if (!isHost && !ready) {
    return (
      <div className="curtain">
        <p>Pon cara seria. Al continuar, los videos sonarán en este dispositivo.</p>
        <button className="button button-main" onClick={onReady}><Icon name="check" />Estoy listo</button>
      </div>
    )
  }
  if (isHost && room.players.length === 1) {
    return (
      <div className="curtain">
        <p>Invita a tus amigos con este código</p>
        <strong className="big-code">{code}</strong>
        <CopyLink code={code} main />
      </div>
    )
  }
  const text = room.queue.length === 0
    ? 'Falta un video. Cualquiera puede agregarlo.'
    : isHost ? 'Hay video. Empieza la partida cuando estén listos.' : 'El anfitrión está por empezar.'
  return <div className="curtain"><p>{text}</p></div>
}

export default function Room({ game }) {
  const { room, item, isHost, myId, playback } = game
  const camera = useCamera()
  const streams = useCalls({
    peer: game.peer, inbox: game.inbox, myId, players: room.players, stream: camera.stream,
  })
  const [player, setPlayer] = useState(null)
  const cinema = useCinema()
  const [dialog, setDialog] = useState(null) // 'settings' o 'leave'
  const me = room.players.find((player) => player.id === myId)
  const notice = useNotice(room.notice)
  const spin = room.spins[0] ?? null
  const inPlay = room.game.phase === 'playing'
  const alive = inPlay && me?.lives > 0
  const running = (isHost ? room.status : playback?.status) === 'playing'
  const ready = isHost || Boolean(me?.ready)

  // Solo se pregunta si salir le arruina algo a alguien.
  const leave = () => {
    if (alive || (isHost && room.players.length > 1)) setDialog('leave')
    else game.leave()
  }

  const canSkip = Boolean(item) && room.queue.length > 0 && !spin
  // Las reglas no cambian a media partida; la cámara y el micrófono son de cada quien.
  const canSetRoom = isHost && !inPlay
  const devices = <Devices camera={camera} locked={alive} />

  const lists = [{
    title: 'Videos',
    count: room.queue.length,
    content: (
      <Queue queue={room.queue} isHost={isHost} playing={Boolean(item)}
        onAdd={game.addVideo} onRemove={game.removeVideo} />
    ),
  }]
  if (room.settings.roulette) {
    lists.push({
      title: 'Retos',
      count: room.challenges.length,
      content: (
        <Challenges room={room} isHost={isHost} onAdd={game.addChallenge} onRemove={game.removeChallenge} />
      ),
    })
  }

  return (
    <div ref={cinema.ref} className={`room ${cinema.on ? 'cinema' : ''}`}>
      <header>
        <div className="invite">
          <span>Sala <strong>{game.code}</strong></span>
          <CopyLink code={game.code} />
        </div>
        <p className="rules">{summaryOf(room.settings)}</p>
        <button className="link-button" onClick={() => setDialog('settings')}>
          <Icon name="settings" /><span>Configurar</span>
        </button>
        <button className="link-button" onClick={leave}>
          <Icon name="exit" /><span>{isHost ? 'Cerrar sala' : 'Salir'}</span>
        </button>
      </header>

      <main className={isHost ? 'with-next' : ''}>
        <div className="theater">
          <div className={`stage ${spin ? 'stage-held' : ''}`}>
            {isHost && (
              <HostPlayer item={item} held={Boolean(spin)} onStatus={game.setStatus} onEnded={game.next}
                onError={game.reportError} setClock={game.setClock} onPlayer={setPlayer} />
            )}
            {!isHost && ready && <GuestPlayer playback={playback} onError={game.reportError} onPlayer={setPlayer} />}
            {spin && (
              <Roulette key={spin.id} spin={spin} myId={myId} isHost={isHost}
                onSpin={game.spin} onFinish={game.finishSpin} />
            )}
            {!spin && (!item || !ready) && (
              <Curtain room={room} code={game.code} isHost={isHost} ready={ready} onReady={game.ready} />
            )}
          </div>
          {isHost && (
            <button className="next" onClick={game.next} disabled={!canSkip}
              title={canSkip ? `Sigue el video de ${room.queue[0].addedBy}` : 'No hay otro video en la cola'}>
              <Icon name="next" />Siguiente
            </button>
          )}
        </div>
        <Controls player={player} itemId={item?.id} isHost={isHost} held={Boolean(spin)} cinema={cinema} />
        <Game room={room} item={item} myId={myId} isHost={isHost} notice={notice}
          onStart={game.startGame} onCancel={game.cancelGame} onNext={game.next} />
        <Cameras players={room.players} myId={myId} streams={streams} ownStream={camera.stream}
          inGame={room.game.phase !== 'waiting'} lives={room.game.lives} notice={notice} />
      </main>

      <aside>
        {me && (
          <Me me={me} camera={camera} detector={{
            counting: Boolean(alive && item && running && !spin),
            locked: alive,
            onDetecting: game.setDetecting,
            onFault: game.reportFault,
          }} />
        )}
        <Tabs tabs={lists} />
        <LegalLinks />
      </aside>

      <p className="sr-only" role="status">{notice?.text}</p>

      {dialog === 'settings' && (
        <Dialog title={canSetRoom ? 'Configuración' : 'Cámara y micrófono'} onClose={() => setDialog(null)}>
          {canSetRoom ? (
            <Tabs tabs={[
              { title: 'Sala', content: <Settings settings={room.settings} onChange={game.changeSettings} /> },
              { title: 'Cámara y micrófono', content: devices },
            ]} />
          ) : devices}
          <div className="dialog-actions">
            <button className="button button-main" onClick={() => setDialog(null)}>Listo</button>
          </div>
        </Dialog>
      )}
      {dialog === 'leave' && (
        <Dialog title={isHost ? '¿Cerrar la sala?' : '¿Salir de la partida?'} onClose={() => setDialog(null)}>
          <p>{isHost ? 'Todos los jugadores saldrán y la partida se perderá.' : 'Si sales ahora, pierdes.'}</p>
          <div className="dialog-actions">
            <button className="button" onClick={() => setDialog(null)}>Quedarme</button>
            <button className="button button-main" onClick={game.leave}>{isHost ? 'Cerrar sala' : 'Salir'}</button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
