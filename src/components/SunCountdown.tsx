// The nav chip doubles as the light/dark toggle, in movie-house language:
//   • light mode → "Lights down" (dim the room: switch to dark)
//   • dark mode  → "Lights up"   (bring the lights back: switch to light)
// The mode itself still follows local daylight until the user clicks (see
// useDaylight); this chip only labels and flips it — no sunrise/sunset timing.
export function SunCountdown({ dark, onToggle }: { dark: boolean; onToggle: () => void }) {
  const label = dark ? 'Lights up' : 'Lights down'
  return (
    <button
      type="button"
      className="rgm-chip rgm-sun-chip"
      onClick={onToggle}
      aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`}
      title={`Switch to ${dark ? 'light' : 'dark'} mode`}
    >
      {label}
    </button>
  )
}
