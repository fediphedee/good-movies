import { useEffect, useState } from 'react'
import { daylight } from '../lib/daylight'

// The sun chip doubles as the light/dark toggle. Its text narrates the mode's
// relationship to the real sun, as a Linklater-style title:
//   • mode matches the sky  → counts DOWN to the next flip
//       day + light  → "… Before Sunset"    (until it gets dark)
//       night + dark  → "… Before Sunrise"  (until it gets light)
//   • mode is held against the sky (manual override) → counts UP since the last
//       day + dark   → "… After Sunrise"    (how long since the sun came up)
//       night + light → "… After Sunset"    (how long since the sun went down)
// Always reads the *real* sun times, even under the ?sun= preview override.
function duration(ms: number) {
  const mins = Math.max(1, Math.round(ms / 60000))
  return mins < 60 ? `${mins} min.` : `${Math.floor(mins / 60)} h ${mins % 60} min.`
}

function read(dark: boolean) {
  const d = daylight(undefined, { ignoreForce: true })
  const realNight = d.night
  const now = Date.now()
  // Mode matches the sky → count down to the next sunrise/sunset.
  if (dark === realNight) {
    return `${duration(d.nextChange.getTime() - now)} Before ${realNight ? 'Sunrise' : 'Sunset'}`
  }
  // Mode held against the sky → count up since the last sunrise/sunset.
  return `${duration(now - d.lastChange.getTime())} After ${realNight ? 'Sunset' : 'Sunrise'}`
}

export function SunCountdown({ dark, onToggle }: { dark: boolean; onToggle: () => void }) {
  const [text, setText] = useState(() => read(dark))

  // Refresh when the mode changes and on a slow tick (the counter creeps).
  useEffect(() => {
    setText(read(dark))
    const t = setInterval(() => setText(read(dark)), 30_000)
    return () => clearInterval(t)
  }, [dark])

  return (
    <button
      type="button"
      className="rgm-btn-link rgm-sun-chip"
      onClick={onToggle}
      aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`}
      title={`Switch to ${dark ? 'light' : 'dark'} mode`}
      style={{
        fontFamily: 'var(--font)',
        fontSize: '12px',
        letterSpacing: '0.08em',
        whiteSpace: 'nowrap',
        // Underline at rest so it reads as clickable without a hover (mobile has
        // none). Offset a little so the descenders/counter stay legible.
        textDecoration: 'underline',
        textUnderlineOffset: '3px',
        textDecorationThickness: '1px',
        transition: 'color 0.15s ease',
      }}
    >
      {text}
    </button>
  )
}
