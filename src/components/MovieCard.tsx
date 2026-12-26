import { useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import type { Movie } from '../hooks/useMovieSearch'
import { posterUrl } from '../lib/poster'
import { PosterSticker } from './PosterSticker'

// Mobile single-movie view: one film at a time, poster-forward and centred.
// Tapping the poster flips it over to reveal the synopsis and a link out to
// Letterboxd. The "next movie" CTA sits between the credits and the poster so
// only title length (not synopsis length) can shift the touch point.
//
// Touch: a Tinder-style swipe in EITHER direction flings the card off-screen
// and loads the next film (same action as the button). The card follows the
// finger; a swipe shorter than the threshold springs back, and a horizontal
// swipe suppresses the tap-to-flip so the two gestures don't collide. A tap
// flips the whole card (poster + title + credits) to its synopsis side.
const SWIPE_THRESHOLD = 80 // px of horizontal travel (either way) that commits to "next"

export function MovieCard({ movie, onNext }: { movie: Movie; onNext?: () => void }) {
  const src = posterUrl(movie, 'w500')
  // Flip state resets whenever the film changes (e.g. "Next movie").
  const [flipped, setFlipped] = useState(false)
  useEffect(() => { setFlipped(false) }, [movie.id])

  // ── Swipe-right-to-advance ──────────────────────────────────────
  // The drag is tracked on `window`, not on the element, so the release is
  // always caught even if the pointer leaves the card or a re-render lands
  // mid-gesture — otherwise the card can freeze off-centre.
  const canSwipe = !!onNext
  const [dx, setDx] = useState(0)          // live horizontal offset of the card
  const [animate, setAnimate] = useState(false) // ease transform (fling / spring-back)
  const startRef = useRef<{ x: number; y: number } | null>(null)
  const dxRef = useRef(0)                   // latest offset, read on release
  const swipedRef = useRef(false)           // this gesture became a horizontal swipe
  const suppressClick = useRef(false)       // ...so tap-to-flip doesn't also fire
  const busyRef = useRef(false)             // mid-fling: ignore new input
  // onNext can change between renders; read the latest via a ref so the drag
  // handlers can stay stable (added/removed from window by identity).
  const onNextRef = useRef(onNext)
  useEffect(() => { onNextRef.current = onNext })

  const setOffset = useCallback((v: number) => { dxRef.current = v; setDx(v) }, [])

  // Fling the card off one side, then drop the next one in centred. Shared by
  // swipe-release and the "Next movie" button so the button teaches the gesture.
  const fling = useCallback((dir: number) => {
    if (busyRef.current) return
    busyRef.current = true
    setAnimate(true)
    setOffset(dir * window.innerWidth)
    window.setTimeout(() => {
      onNextRef.current?.()
      setAnimate(false)
      setOffset(0)
      busyRef.current = false
    }, 260)
  }, [setOffset])

  const moveDrag = useCallback((e: PointerEvent) => {
    if (!startRef.current) return
    const mx = e.clientX - startRef.current.x
    const my = e.clientY - startRef.current.y
    // Lock into a horizontal swipe only once it clearly beats vertical travel,
    // so an up/down scroll is never stolen.
    if (!swipedRef.current && Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my)) {
      swipedRef.current = true
    }
    if (swipedRef.current) { e.preventDefault(); setOffset(mx) }
  }, [setOffset])

  const endDrag = useCallback(() => {
    window.removeEventListener('pointermove', moveDrag)
    window.removeEventListener('pointerup', endDrag)
    window.removeEventListener('pointercancel', endDrag)
    if (!startRef.current) return
    startRef.current = null
    const committed = swipedRef.current && Math.abs(dxRef.current) > SWIPE_THRESHOLD
    if (swipedRef.current) suppressClick.current = true
    if (committed) {
      // Fling off the side the user swiped toward (left or right both advance).
      fling(Math.sign(dxRef.current))
    } else {
      setAnimate(true)
      setOffset(0)                  // spring back
    }
    swipedRef.current = false
  }, [moveDrag, setOffset, fling])

  function startDrag(e: ReactPointerEvent) {
    if (busyRef.current) return
    // Clear any stale suppress flag: a committed fling moves too far to emit a
    // click, so without this the next genuine tap would be swallowed.
    suppressClick.current = false
    startRef.current = { x: e.clientX, y: e.clientY }
    swipedRef.current = false
    setAnimate(false)
    window.addEventListener('pointermove', moveDrag, { passive: false })
    window.addEventListener('pointerup', endDrag)
    window.addEventListener('pointercancel', endDrag)
  }

  // Remove any lingering window listeners if we unmount mid-drag.
  useEffect(() => () => {
    window.removeEventListener('pointermove', moveDrag)
    window.removeEventListener('pointerup', endDrag)
    window.removeEventListener('pointercancel', endDrag)
  }, [moveDrag, endDrag])

  const poster = src ? (
    <img
      src={src}
      alt={movie.title}
      draggable={false}
      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
    />
  ) : (
    <span style={{ fontSize: '11px', color: 'var(--muted)', letterSpacing: '0.06em' }}>NO POSTER</span>
  )

  // Flippable only when there's something to show on the back.
  const canFlip = !!(movie.synopsis || movie.letterboxdUri)

  function toggleFlip() {
    // A swipe just ended → swallow the click it generated rather than flipping.
    if (suppressClick.current) { suppressClick.current = false; return }
    setFlipped(f => !f)
  }

  // Card tilts a touch as it travels and fades slightly as it leaves — the
  // familiar Tinder physics, clamped so it stays subtle.
  const rot = Math.max(-10, Math.min(10, dx * 0.04))
  const fade = 1 - Math.min(Math.abs(dx) / 700, 0.35)

  return (
    <article
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: '16px',
        padding: '24px 0 8px',
        opacity: 0,
        animation: 'fadeIn 0.3s ease forwards',
      }}
    >
      {/* Swipeable + perspective wrapper: the whole card translates with the
          finger, and gives the flip its 3D depth. */}
      <div
        onPointerDown={canSwipe ? startDrag : undefined}
        style={{
          // Fill the content column (main already leaves 24px each side).
          width: '100%',
          perspective: '1400px',
          transform: `translateX(${dx}px) rotate(${rot}deg)`,
          opacity: fade,
          transition: animate ? 'transform 0.26s ease, opacity 0.26s ease' : 'none',
          // Let the page scroll vertically; we own horizontal gestures.
          touchAction: 'pan-y',
        }}
      >
        {/* Flip card — tap anywhere to turn the whole thing over. The front sets
            the size; a synopsis too long for the back scrolls inside it, so it
            never moves the "Next movie" button. */}
        <div
          role={canFlip ? 'button' : undefined}
          tabIndex={canFlip ? 0 : undefined}
          aria-pressed={canFlip ? flipped : undefined}
          aria-label={canFlip ? (flipped ? 'Show poster' : 'Show description') : undefined}
          onClick={canFlip ? toggleFlip : undefined}
          onKeyDown={canFlip ? (e: ReactKeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setFlipped(f => !f) }
          } : undefined}
          style={{
            position: 'relative',
            transformStyle: 'preserve-3d',
            WebkitTransformStyle: 'preserve-3d',
            transition: 'transform 0.6s ease',
            transform: flipped ? 'rotateY(180deg)' : 'none',
            cursor: canFlip ? 'pointer' : 'default',
            WebkitTapHighlightColor: 'transparent',
          }}
        >
          {/* Front — poster + title + credits, framed by the card outline */}
          <div
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              pointerEvents: flipped ? 'none' : 'auto',
              border: '1px solid var(--card-outline)',
              borderRadius: 'var(--radius)',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '16px',
            }}
          >
            {/* 20% smaller than the card so the whole thing fits one screen. */}
            <div style={{ width: '80%', position: 'relative' }}>
            <div
              style={{
                aspectRatio: '2 / 3',
                background: 'var(--divider)',
                overflow: 'hidden',
                borderRadius: 'var(--radius)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {poster}
            </div>
            <PosterSticker movie={movie} />
            </div>
            {/* Always as tall as a two-line title plus credits, so "Next movie"
                stays put from film to film. Longer titles still push it down. */}
            <div className="rgm-card-caption">
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.05, paddingTop: '8px' }}>
              {movie.title}
            </h2>
            <div style={{ fontSize: '11px', color: 'var(--muted)', letterSpacing: '0.06em', display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <span>{movie.year}</span>
              {movie.director && <span>{movie.director}</span>}
            </div>
            </div>
          </div>

          {/* Back — synopsis + "see what people say" */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: 'rotateY(180deg)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              pointerEvents: flipped ? 'auto' : 'none',
              background: 'var(--bg)',
              border: '1px solid var(--card-outline)',
              borderRadius: 'var(--radius)',
              padding: '22px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              textAlign: 'left',
            }}
          >
            {movie.synopsis && (
              <p style={{ fontSize: '13px', color: 'var(--fg)', lineHeight: 1.7, minHeight: 0, overflowY: 'auto' }}>
                {movie.synopsis}
              </p>
            )}
            {movie.letterboxdUri && (
              <a
                href={movie.letterboxdUri}
                target="_blank"
                rel="noopener noreferrer"
                onClick={e => e.stopPropagation()}
                style={{
                  marginTop: 'auto',
                  flexShrink: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  fontSize: '12px',
                  letterSpacing: '0.04em',
                  color: 'var(--fg)',
                  borderBottom: '1px solid var(--divider)',
                  paddingBottom: '2px',
                  alignSelf: 'flex-start',
                }}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                  <path d="M3.5 8.5 8.5 3.5M8.5 3.5H4M8.5 3.5V8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                see what people say
              </a>
            )}
          </div>
        </div>
      </div>

      {onNext && (
        <button
          onClick={() => fling(1)}
          className="rgm-btn-primary"
          style={{
            width: '100%',
            minHeight: '48px',
            color: 'var(--bg)',
            border: 'none',
            fontFamily: 'var(--font)',
            fontSize: '12px',
            letterSpacing: '0.15em',
            textTransform: 'uppercase',
            cursor: 'pointer',
          }}
        >
          Next movie
        </button>
      )}
    </article>
  )
}
