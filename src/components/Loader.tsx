import { useEffect, useRef, useState } from 'react'
import { asset } from '../lib/asset'

// The opening loader: a small centred Muybridge race loop with a numeric
// counter that climbs 0 → 100% over ~2s on the light background, then fades
// out to reveal the page. Honours prefers-reduced-motion by skipping straight
// through. This is the whole intro now — the title no longer self-plays clips.
const LOAD_DURATION = 2000 // ms to count 0 → 100%
const FADE_OUT = 550 // ms the overlay takes to dissolve away once full

export function Loader({ onDone }: { onDone: () => void }) {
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
    let raf = 0
    let fade: number
    const step = (now: number) => {
      const p = Math.min(100, Math.round(((now - start) / LOAD_DURATION) * 100))
      setPct(p)
      if (p < 100) {
        raf = requestAnimationFrame(step)
      } else {
        setLeaving(true)
        fade = window.setTimeout(() => done.current(), FADE_OUT)
      }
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
