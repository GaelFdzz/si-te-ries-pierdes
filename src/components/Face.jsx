const MOUTHS = {
  // Serio: listo para jugar.
  serious: <rect x="30" y="66" width="40" height="7" rx="3.5" />,
  // Se rió.
  laughing: <path d="M26 58 H74 A24 24 0 0 1 26 58 Z" />,
  // Distraído: todavía no está listo.
  waiting: <ellipse cx="50" cy="69" rx="7" ry="8" />,
}

export default function Face({ mood = 'serious' }) {
  return (
    <svg className={`face face-${mood}`} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="50" className="face-skin" />
      <g className="face-ink">
        <ellipse cx="34" cy="40" rx="6.5" ry="10" />
        <ellipse cx="66" cy="40" rx="6.5" ry="10" />
        {MOUTHS[mood]}
      </g>
    </svg>
  )
}
