import { useEffect, useRef, useState } from 'react'
import { asset } from '../lib/asset'
import { preloadVideos } from '../lib/preload'

// The opening loader: a small centred Muybridge race loop with a numeric
// counter, on the light background, that dissolves away to reveal the page.
//
// The counter is *real*: it tracks the actual decoding of the hero clips the
// intro is about to flash. Previously it was a fixed 2s timer, so on a cold
// first load the page revealed before any clip had decoded and the opening
// sequence lit each word over nothing. Now we hold the loader until the clips
// are ready (bounded by MIN_MS…MAX_MS), so the first run shows real film — the
// same way it already did after a theme switch had warmed the cache.
const FADE_OUT = 550 // ms the overlay takes to dissolve away once full
const MIN_MS = 900 // keep the loader up at least this long, even on warm cache
const MAX_MS = 9000 // …but never trap the user past this if a clip is slow
const CREEP_MS = 5000 // the counter trickles toward ~90% over this long while loading

export function Loader({ clipUrls, onDone }: { clipUrls: string[]; onDone: () => void }) {
  const [pct, setPct] = useState(0)
  const [leaving, setLeaving] = useState(false)
  // Keep the latest onDone without restarting the timer when App re-renders.
  const done = useRef(onDone)
  done.current = onDone

  useEffect(() => {
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setPct(100)
      done.current()
      return
    }

    const start = performance.now()
    let loaded = 0 // real progress, 0 → 1, as clips finish decoding
    let ready = false // every clip decoded, or the preload timed out
    let raf = 0
    let fade = 0

    // Kick off the real preload; feed its progress into `loaded`.
    preloadVideos(clipUrls, {
      timeout: MAX_MS,
      onProgress: (d, t) => { loaded = t ? d / t : 1 },
    }).then(() => { ready = true })

    const step = (now: number) => {
      const elapsed = now - start
      // A time-based trickle so the number always moves even before the first
      // clip lands, capped below full until loading actually finishes.
      const creep = Math.min(0.9, elapsed / CREEP_MS)
      const finished = ready && elapsed >= MIN_MS
      const shown = finished ? 1 : Math.min(0.97, Math.max(loaded, creep))
      setPct(Math.round(shown * 100))
      if (finished) {
        setLeaving(true)
        fade = window.setTimeout(() => done.current(), FADE_OUT)
        return
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)

    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(fade)
    }
  }, [])

  return (
    <div
      aria-hidden
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'var(--bg)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '18px',
        opacity: leaving ? 0 : 1,
        transition: `opacity ${FADE_OUT}ms ease`,
        pointerEvents: leaving ? 'none' : 'auto',
      }}
    >
      <img
        src={asset('/muybridge_race.gif')}
        alt=""
        style={{ width: '112px', height: 'auto', display: 'block' }}
      />
      <p
        style={{
          fontFamily: 'var(--font)',
          fontSize: '13px',
          lineHeight: 1.5,
          letterSpacing: '0.01em',
          color: 'var(--fg)',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {pct}%
      </p>
    </div>
  )
}
