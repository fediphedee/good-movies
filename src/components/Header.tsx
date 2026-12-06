import { asset } from '../lib/asset'
import { SunCountdown } from './SunCountdown'

interface HeaderProps {
  onHome?: () => void
  /** Current displayed mode (true = dark), shown by the sun chip. */
  dark?: boolean
  /** Sun-chip click — toggles light/dark mode. */
  onToggleTheme?: () => void
  /** During the landing intro only the wordmark shows; the logo, countdown and
      divider (the "chrome") fade in once the intro finishes. Defaults to on. */
  showChrome?: boolean
}

export function Header({ onHome, dark = false, onToggleTheme, showChrome = true }: HeaderProps) {
  const chrome = {
    opacity: showChrome ? 1 : 0,
    transition: 'opacity 0.4s ease',
    pointerEvents: showChrome ? 'auto' : 'none',
  } as const
  return (
    <header>
      <div
        style={{
          // 1fr | auto | 1fr keeps the wordmark centred now that nothing
          // balances the logo on the right
          display: 'grid',
          gridTemplateColumns: '1fr auto 1fr',
          alignItems: 'center',
          padding: '20px 24px 18px',
        }}
      >
        <a
          href={import.meta.env.BASE_URL}
          aria-label="Pretty Good Movies — home"
          onClick={e => {
            if (onHome) {
              e.preventDefault()
              onHome()
            }
          }}
          style={{ display: 'block', lineHeight: 0, justifySelf: 'start', ...chrome }}
        >
          <img
            src={asset('/muybridge_race.gif')}
            alt="Pretty Good Movies"
            style={{ height: '60px', display: 'block' }}
          />
        </a>
        <p
          className="max-sm:hidden"
          style={{
            fontFamily: 'var(--font)',
            fontSize: '11px',
            fontWeight: 400,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            lineHeight: 1.4,
            textAlign: 'center',
            color: 'var(--fg)',
          }}
        >
          Pretty Good<br />Movies
        </p>
        {/* explicit column: the wordmark is display:none on mobile, which
            would otherwise let this auto-place into the centre slot */}
        <div style={{ gridColumn: 3, justifySelf: 'end', ...chrome }}>
          {onToggleTheme && <SunCountdown dark={dark} onToggle={onToggleTheme} />}
        </div>
      </div>
      <hr style={chrome} />
    </header>
  )
}
