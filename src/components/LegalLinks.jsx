const to = (section) => ({ href: `./legal.html#${section}`, target: '_blank', rel: 'noreferrer' })

/** Se abren en otra pestaña para no sacar a nadie de su sala. */
export function PrivacyLink() {
  return <a {...to('privacidad')}>Privacidad</a>
}

export default function LegalLinks() {
  return (
    <nav className="legal-links" aria-label="Información legal">
      <PrivacyLink />
      <a {...to('terminos')}>Términos</a>
      <a {...to('creditos')}>Créditos</a>
    </nav>
  )
}

/** Va junto a los botones para crear una sala o entrar. */
export function Acceptance() {
  return (
    <p className="acceptance">
      Al crear una sala o entrar, aceptas los <a {...to('terminos')}>términos de uso</a>, la{' '}
      <a {...to('privacidad')}>privacidad</a> y los{' '}
      <a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer">términos de YouTube</a>.
    </p>
  )
}
