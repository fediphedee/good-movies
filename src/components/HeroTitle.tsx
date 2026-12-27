import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, KeyboardEvent as ReactKeyboardEvent } from 'react'
import { asset } from '../lib/asset'
import { preloadVideos } from '../lib/preload'

interface WordConfig {
  word: string
  videoLight?: string
  videoDark?: string
}

// The title reads "…watching today?" in daylight and "…watching tonight?"
// after sunset (the theme flips with it). The whole line sits dimmed (40%
// opacity); the image-bearing words are the interactive ones. Hovering one
// (mouse) or tapping it (touch) lifts that word to full colour and plays its
// film clip in a single layer that sits *behind the entire title* (every line,
// not just the hovered word) — farrynheight.com style. The title wraps
// naturally with the viewport — no forced line breaks.
const WORDS: WordConfig[] = [
  { word: 'What',     videoLight: '/videos/what-light.mp4',     videoDark: '/videos/what-dark.mp4' },
  { word: 'do' },
  { word: 'you' },
  { word: 'feel',     videoLight: '/videos/feel-light.mp4',     videoDark: '/videos/feel-dark.mp4' },
  { word: 'like' },
  { word: 'watching', videoLight: '/videos/watching-light.mp4', videoDark: '/videos/watching-dark.mp4' },
  { word: 'tonight?', videoLight: '/videos/tonight-light.mp4',  videoDark: '/videos/tonight-dark.mp4' },
]

// The opening flourish steps through the four clip-bearing words in reading
// order — What → feel → watching → tonight?/today? — lighting each one and
// flashing its clip for a fraction of a second, once, then clearing before the
// next. Fixed timers (not clip length) so it's crisp and identical on desktop
// and mobile. Tweak these two numbers to retime it.
const SEQUENCE = WORDS.filter(w => w.videoLight || w.videoDark).map(w => w.word)
const HOLD = 520 // ms a word stays lit with its clip showing
const GAP = 130 // ms of darkness between one word and the next

const DIM = 0.4 // resting opacity for every word

// Pick a clip for the current theme, falling back to the other theme's clip
// when a variant is missing (the current asset set is incomplete).
function clipFor(c: WordConfig | undefined, dark: boolean): string | null {
  if (!c) return null
  const src = dark ? (c.videoDark ?? c.videoLight) : (c.videoLight ?? c.videoDark)
  return src ?? null
}

// The resolved URLs of every clip the opening sequence will play in a given
// theme — what the Loader preloads so the first run shows real film. Resolved
// with asset() so they match exactly the src the <video> later loads.
function heroClipUrls(dark: boolean): string[] {
  return WORDS
    .map(w => clipFor(w, dark))
    .filter((s): s is string => !!s)
    .map(asset)
}

// Mobile plays the one 'watching' clip, under a still that hides once it runs.
// iOS can't be relied on to autoplay inline (Low Power Mode blocks it outright),
// so the still fills the gap until it does, or until the first touch anywhere on
// the page. The stills are Federica's picks, one per theme.
const MOBILE_POSTER = {
  light: '/movies-stills/watching-placeholder.png',
  dark: '/movies-stills/watching-placeholder-dark.avif',
}
function mobilePosterUrl(dark: boolean): string {
  return asset(dark ? MOBILE_POSTER.dark : MOBILE_POSTER.light)
}

// What the Loader warms, per device. Desktop warms all four clips (the intro
// flashes them). Mobile warms only the tiny poster image — fast, and it never
// stalls the loader the way warming a non-playing <video> does on iOS.
export function introClipUrls(dark: boolean, mobile: boolean): string[] {
  if (!mobile) return heroClipUrls(dark)
  return [mobilePosterUrl(dark)]
}

export function HeroTitle({ dark, revealed, mobile = false }: { dark: boolean; revealed?: boolean; mobile?: boolean }) {
  // The word whose clip is currently revealed (hovered on desktop, tapped on
  // mobile, or lit by the opening sequence). Null = nothing revealed.
  const [active, setActive] = useState<string | null>(null)
  // Mobile: whether the clip is really running. Until it is, a still covers the
  // video, because iOS draws its own play button on one it won't autoplay.
  const [playing, setPlaying] = useState(false)
  // Remember how the last interaction started, so a touch-tap toggles the
  // clip while a mouse-click doesn't fight the hover state.
  const ptr = useRef<'mouse' | 'pen' | 'touch'>('mouse')
  const videoRef = useRef<HTMLVideoElement>(null)
  const clipLayerRef = useRef<HTMLSpanElement>(null)
  // Per-word element refs, so the clip layer can be centred on the active word.
  const wordRefs = useRef<Record<string, HTMLSpanElement | null>>({})

  const activeClip = clipFor(WORDS.find(w => w.word === active), dark)

  // Opening flourish: once the page is revealed, step through all four
  // clip-bearing words in order, flashing each clip once for a fraction of a
  // second. It re-runs every time this effect's deps change — on the first
  // reveal, and again each time the theme flips (dark) — so the videos play
  // afresh on every light/dark switch. Identical on desktop and mobile; fixed
  // timers keep it crisp regardless of clip length. Reduced-motion stays calm.
  //
  // We wait for this theme's clips to be decoded before stepping, so every word
  // flashes real film rather than lighting over nothing. On the first load the
  // Loader has already warmed them (preloadVideos is memoised), so this resolves
  // at once; on a theme flip it waits for the new theme's clips, with a timeout
  // fallback so a slow clip never stalls the sequence.
  //
  // Mobile is different: rapidly swapping the <video> src to flash four clips is
  // unreliable on mobile Safari (it serialises and throttles video loads), which
  // is why the flashing sequence never showed on phones. There we skip the
  // sequence entirely and simply loop the 'watching' clip behind the title once
  // it's loaded — a single clip, no swapping.
  useEffect(() => {
    if (!revealed) return

    // Mobile: no flashing sequence. Light "watching" so its still shows
    // at once, and the clip takes over as soon as the phone allows. Nothing waits on a download.
    if (mobile) { setActive('watching'); return () => setActive(null) }

    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) { setActive(null); return }

    let cancelled = false

    const timers: number[] = []
    preloadVideos(introClipUrls(dark, false), { timeout: 4000 }).then(() => {
      if (cancelled) return
      let t = 0
      for (const word of SEQUENCE) {
        const at = t
        timers.push(window.setTimeout(() => { if (!cancelled) setActive(word) }, at))
        timers.push(window.setTimeout(() => { if (!cancelled) setActive(a => (a === word ? null : a)) }, at + HOLD))
        t += HOLD + GAP
      }
    })
    return () => {
      cancelled = true
      timers.forEach(clearTimeout)
      setActive(null)
    }
  }, [revealed, dark, mobile])

  // Load + play the active clip; pause when nothing is revealed. Swapping the
  // src on activation keeps us from preloading every (large) clip at once.
  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    if (!activeClip) { v.pause(); return }
    const full = asset(activeClip)
    // React only sets muted as a property; iOS also looks for the attribute
    // when it decides whether a video may start by itself.
    v.defaultMuted = true
    v.muted = true
    if (v.getAttribute('src') !== full) { v.src = full; v.load() }
    v.currentTime = 0
    const play = () => { if (v.paused && !document.hidden) v.play()?.catch(() => {}) }
    play()

    // Phones can refuse that first play (Low Power Mode, data savers) or pause
    // the clip when the page goes to the background. Try again once it has
    // loaded, on coming back to the page, and on a touch anywhere: a touch is
    // what iOS needs to allow it.
    v.addEventListener('canplay', play)
    window.addEventListener('pageshow', play)
    document.addEventListener('visibilitychange', play)
    document.addEventListener('touchend', play, { passive: true })
    document.addEventListener('click', play)
    return () => {
      v.removeEventListener('canplay', play)
      window.removeEventListener('pageshow', play)
      document.removeEventListener('visibilitychange', play)
      document.removeEventListener('touchend', play)
      document.removeEventListener('click', play)
    }
  }, [activeClip])

  // Centre the (behind-everything) clip layer on the active word. Re-runs on
  // resize so it stays aligned as the title reflows.
  useEffect(() => {
    const place = () => {
      const layer = clipLayerRef.current
      const el = active ? wordRefs.current[active] : null
      if (!layer || !el) return
      layer.style.left = `${el.offsetLeft + el.offsetWidth / 2}px`
      layer.style.top = `${el.offsetTop + el.offsetHeight / 2}px`
    }
    place()
    if (!active) return
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [active, dark])

  return (
    <h1 className="rgm-hero" style={{
      fontFamily: 'var(--font-display)',
      fontWeight: 400,
      letterSpacing: '-0.03em',
      lineHeight: 1.05,
      marginTop: '20px',
      marginBottom: '40px',
      textAlign: 'center',
      isolation: 'isolate',
      position: 'relative',
      left: '50%',
      width: 'min(988px, 92vw)',
      transform: 'translateX(-50%)',
      color: 'var(--fg)',
      // Paint the page colour inside the title so the active word's
      // difference-blend has a backdrop everywhere — over the clip AND over the
      // bare edges that hang off it. Seamless: it's the same colour as the page.
      background: 'var(--bg)',
    }}>
      {/* One clip layer, behind the whole title (every line sits on top of it),
          centred on whichever word is active. */}
      <span
        ref={clipLayerRef}
        aria-hidden
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          width: '50%',
          height: '50%',
          transform: 'translate(-50%, -50%)',
          overflow: 'hidden',
          opacity: activeClip ? 1 : 0,
          transition: 'opacity 0.18s ease',
          pointerEvents: 'none',
          zIndex: -1,
        }}
      >
        <video
          ref={videoRef}
          muted
          // autoPlay is the attribute iOS Safari actually trusts: a muted,
          // playsInline, looping video with the declarative autoplay flag plays
          // inline as chrome-less background film. Without it, playback relies on
          // a scripted v.play() that WebKit often refuses (Low Power Mode, no
          // user gesture) — and a paused <video> with no poster is exactly what
          // makes iOS paint its native play-button overlay. The src is only ever
          // set while a word is active, so autoPlay can't start anything early.
          autoPlay
          // The clip loops for as long as its word is lit — the opening
          // sequence and hovers alike just toggle which word is active, and the
          // timers (or the pointer leaving) decide when the clip disappears.
          loop
          playsInline
          // Decorative only: keep it out of the tab order and off remote/PiP
          // controls so no player chrome can ever attach to it.
          tabIndex={-1}
          disableRemotePlayback
          controls={false}
          onPlaying={() => setPlaying(true)}
          onEmptied={() => setPlaying(false)}
          // Paused by the phone, not by us: the play button would be back
          onPause={() => { if (activeClip) setPlaying(false) }}
          preload="none"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
        {/* The still belongs to 'watching', so other words get a
            plain cover for the moment their clip takes to start. */}
        {mobile && (
          <span style={{ position: 'absolute', inset: 0, background: 'var(--bg)', visibility: playing ? 'hidden' : 'visible' }}>
            {active === 'watching' && (
              <img src={mobilePosterUrl(dark)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            )}
          </span>
        )}
      </span>

      {WORDS.map(({ word, videoLight, videoDark }) => {
        const hasVideo = !!(videoLight || videoDark)
        const isActive = active === word
        // Day/night wording; the config keeps "tonight?" as the stable key
        const label = word === 'tonight?' && !dark ? 'today?' : word

        const reveal = () => setActive(word)
        const hide = () => setActive(a => (a === word ? null : a))
        const toggle = () => setActive(a => (a === word ? null : word))

        return (
            <span
              key={word}
              ref={hasVideo ? (el => { wordRefs.current[word] = el }) : undefined}
              {...(hasVideo
                ? {
                    role: 'button' as const,
                    tabIndex: 0,
                    'aria-pressed': isActive,
                    onPointerDown: (e: ReactPointerEvent) => { ptr.current = e.pointerType as typeof ptr.current },
                    onPointerEnter: (e: ReactPointerEvent) => { if (e.pointerType === 'mouse') reveal() },
                    onPointerLeave: (e: ReactPointerEvent) => { if (e.pointerType === 'mouse') hide() },
                    onClick: () => { if (ptr.current === 'touch') toggle() },
                    onFocus: reveal,
                    onBlur: hide,
                    onKeyDown: (e: ReactKeyboardEvent) => {
                      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle() }
                    },
                  }
                : {})}
              style={{
                position: 'relative',
                display: 'inline-block',
                marginRight: '0.22em',
                opacity: isActive ? 1 : DIM,
                transition: 'opacity 0.18s ease',
                cursor: hasVideo ? 'pointer' : 'default',
                outline: 'none',
                WebkitTapHighlightColor: 'transparent',
                zIndex: 1,
                // While a clip plays behind a word, invert the word against it so
                // it stays legible over any frame: white text + difference blend
                // reads dark over light film / light over dark film, and dark
                // over the plain bg at the edges. Light mode only — that's where
                // the pale clips wash the black text out; dark mode reads fine.
                ...(isActive && hasVideo && !dark
                  ? { color: '#fff', mixBlendMode: 'difference' as const }
                  : {}),
              }}
            >
              {label}
            </span>
        )
      })}
    </h1>
  )
}
