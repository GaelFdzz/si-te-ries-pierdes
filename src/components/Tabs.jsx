import { useId, useState } from 'react'

/** Pestañas: `[{ title, count, content }]`. Con una sola, queda como un título normal. */
export default function Tabs({ tabs }) {
  const id = useId()
  const [picked, setPicked] = useState(0)
  const active = Math.min(picked, tabs.length - 1)

  const move = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    const next = (active + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length
    setPicked(next)
    event.currentTarget.children[next].focus()
  }

  const label = ({ title, count }) => <>{title}{count > 0 && <b>{count}</b>}</>

  return (
    <section className="lists">
      {tabs.length === 1 ? <h2>{label(tabs[0])}</h2> : (
        <div className="tabs" role="tablist" onKeyDown={move}>
          {tabs.map((tab, i) => (
            <button key={tab.title} role="tab" id={`${id}-${i}`} aria-controls={`${id}-panel-${i}`}
              aria-selected={i === active} tabIndex={i === active ? 0 : -1} onClick={() => setPicked(i)}>
              {label(tab)}
            </button>
          ))}
        </div>
      )}
      {/* Se quedan montadas para no perder lo que se está escribiendo. */}
      {tabs.map((tab, i) => (
        <div key={tab.title} hidden={i !== active}
          {...(tabs.length > 1 && { role: 'tabpanel', id: `${id}-panel-${i}`, 'aria-labelledby': `${id}-${i}` })}>
          {tab.content}
        </div>
      ))}
    </section>
  )
}
