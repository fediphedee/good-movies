import type { CSSProperties } from 'react'
import pretty from '../../LOGO/PRETTY.svg'
import good from '../../LOGO/GOOD.svg'
import movies from '../../LOGO/MOVIES.svg'

// The logo: three tickets, PRETTY, GOOD, MOVIES. Still in the header; stamped
// down one after the other while loading. Sizes and positions come from the composite, LOGO/LOGO.svg.
const W = 258.79
const H = 158.34
const TICKETS = [
  { src: pretty, x: 0, y: 0, w: 169.54 },
  { src: good, x: 30.45, y: 48.27, w: 172.77 },
  { src: movies, x: 86.9, y: 2.45, w: 171.89 },
]

interface StickerLogoProps {
  width: number
  /** Loader only: stamp the tickets down in turn, then keep them hopping. */
  animate?: boolean
}

export function StickerLogo({ width, animate = false }: StickerLogoProps) {
  return (
    <span
      aria-hidden
      className={`rgm-logo${animate ? ' is-animated' : ''}`}
      style={{ width, aspectRatio: `${W} / ${H}` }}
    >
      {TICKETS.map((t, i) => (
        <span
          key={t.src}
          className="rgm-logo-ticket"
          style={{ '--i': i, left: `${(t.x / W) * 100}%`, top: `${(t.y / H) * 100}%`, width: `${(t.w / W) * 100}%` } as CSSProperties}
        >
          <img src={t.src} alt="" draggable={false} />
        </span>
      ))}
    </span>
  )
}
