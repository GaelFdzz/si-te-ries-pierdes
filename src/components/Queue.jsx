import { useState } from 'react'
import { parseVideoId, thumbnailFor } from '../lib/youtube.js'
import Icon from './Icon.jsx'
import PopIn from './PopIn.jsx'

export default function Queue({ queue, isHost, playing, onAdd, onRemove }) {
  const [link, setLink] = useState('')
  const [invalid, setInvalid] = useState(false)

  const submit = (event) => {
    event.preventDefault()
    const videoId = parseVideoId(link)
    setInvalid(!videoId)
    if (!videoId) return
    onAdd(videoId)
    setLink('')
  }

  return (
    <div className="queue">
      <form className="add-video" onSubmit={submit} noValidate>
        <input type="url" value={link} placeholder="Enlace de YouTube"
          aria-label="Enlace de YouTube" aria-invalid={invalid} aria-describedby="link-error"
          onChange={(event) => { setLink(event.target.value); setInvalid(false) }} />
        <button className="button"><Icon name="plus" />Agregar</button>
      </form>
      <p id="link-error" className="form-message" role="status">
        {invalid && 'Ese enlace no es de un video de YouTube. Copia el enlace completo.'}
      </p>
      {queue.length === 0 ? (
        <p className="empty">{playing ? 'No hay más videos en la cola.' : 'Busca un video que haga reír y pega aquí su enlace.'}</p>
      ) : (
        <ol>
          {queue.map((item, index) => (
            <PopIn key={item.id}>
              <img src={thumbnailFor(item.videoId)} alt="" width="96" height="54" />
              <span><strong>{index === 0 ? 'Sigue' : `En ${index + 1}.º lugar`}</strong>Lo puso {item.addedBy}</span>
              {isHost && (
                <button className="icon-button" onClick={() => onRemove(item.id)}
                  aria-label={`Quitar el video ${index + 1}, de ${item.addedBy}`}>
                  <Icon name="cross" />
                </button>
              )}
            </PopIn>
          ))}
        </ol>
      )}
    </div>
  )
}
