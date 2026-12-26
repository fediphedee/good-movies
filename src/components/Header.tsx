import { StickerLogo } from './StickerLogo'
import { SunCountdown } from './SunCountdown'

interface HeaderProps {
  onHome?: () => void
  /** Current displayed mode (true = dark), shown by the sun chip. */
  dark?: boolean
  /** Sun-chip click — toggles light/dark mode. */
  onToggleTheme?: () => void
  /** The logo, countdown and divider (the "chrome") fade in once the landing
      intro finishes. Defaults to on. */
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
          display: 'flex',
          justifyContent: 'space-between',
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
          style={{ display: 'block', lineHeight: 0, ...chrome }}
        >
          {/* 60px tall */}
          <StickerLogo width={98} />
        </a>
        <div style={chrome}>
          {onToggleTheme && <SunCountdown dark={dark} onToggle={onToggleTheme} />}
        </div>
      </div>
      <hr style={chrome} />
    </header>
  )
}
