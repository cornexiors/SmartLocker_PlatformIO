import BrandMark from './BrandMark.jsx'

export default function BrandLogo({ compact = false }) {
  return (
    <span
      className={`brand-logo${compact ? ' brand-logo--compact' : ''}`}
      role="img"
      aria-label="keepeasy, Locker & Storage"
    >
      <BrandMark />
      <span className="brand-logo__text" aria-hidden="true">
        <span className="brand-logo__name">
          <span>keep</span><span className="brand-logo__easy">easy</span>
        </span>
        {!compact && <span className="brand-logo__tagline">Locker &amp; Storage</span>}
      </span>
    </span>
  )
}
