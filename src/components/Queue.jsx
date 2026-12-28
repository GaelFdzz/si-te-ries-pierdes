import { useState } from 'react'
import { parseVideoId, thumbnailFor } from '../lib/youtube.js'
import Icon from './Icon.jsx'
import PopIn from './PopIn.jsx'

export default function Queue({ queue, isHost, onAdd, onRemove }) {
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
    <section className="queue">
      <h2>Siguientes videos</h2>
      <form className="add-video" onSubmit={submit} noValidate>
        <input type="url" value={link} placeholder="https://youtu.be/…"
          aria-label="Enlace de YouTube" aria-invalid={invalid} aria-describedby="link-error"
          onChange={(event) => { setLink(event.target.value); setInvalid(false) }} />
        <button className="button"><Icon name="plus" />Agregar video</button>
      </form>
      <p id="link-error" className="form-message" role="status">
        {invalid && 'Ese enlace no es de un video de YouTube. Copia el enlace completo.'}
      </p>
      {queue.length === 0 ? (
        <p className="empty">La cola está vacía. Pega el enlace de un video que haga reír.</p>
      ) : (
        <ol>
          {queue.map((item, index) => (
            <PopIn key={item.id}>
              <img src={thumbnailFor(item.videoId)} alt="" width="112" height="63" />
              <span>{index === 0 ? 'Sigue el' : 'Video'} de {item.addedBy}</span>
              {isHost && (
                <button className="link-button" onClick={() => onRemove(item.id)}
                  aria-label={`Quitar el video ${index + 1}, de ${item.addedBy}`}>
                  <Icon name="cross" />Quitar
                </button>
              )}
            </PopIn>
          ))}
        </ol>
      )}
    </section>
  )
}
