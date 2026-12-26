import { useState, useRef, useEffect, useLayoutEffect } from 'react'
import { Button } from '@cloudflare/kumo/components/button'
import { Text } from '@cloudflare/kumo/components/text'
import { Header } from './components/Header'
import { HeroTitle, introClipUrls } from './components/HeroTitle'
import { Loader } from './components/Loader'
import { MovieResult } from './components/MovieResult'
import { MovieCard } from './components/MovieCard'
import { shuffle, useMovieSearch, isCuratedVibeQuery } from './hooks/useMovieSearch'
import type { Movie } from './hooks/useMovieSearch'
import { useTheme } from './hooks/useDaylight'
import { isChristmasSeasonOpen } from './lib/christmas'
import { asset } from './lib/asset'

// Trimmed to four to keep the start screen uncluttered. Parked for later:
// '70s vibes', 'funny but not stupid', 'I want to feel something',
// 'late night, can\'t sleep', 'something Italian', 'best films of the 80s'.
// Each prompt answers the hero question ("What do you feel like watching
// tonight?") in the viewer's words; the curated list lives behind it.
const PROMPTS = [
  'something that feels like a dream',
  'a hidden gem',
  'something for the girls',
  'a classic I haven\'t seen',
]

// Short mood examples the search placeholder types out, one after another, to
// signal "type your vibe here". Kept lowercase and brief so they read as hints.
const PLACEHOLDER_MOODS = [
  'something relaxing',
  'slow and beautiful',
  'a feel-good rewatch',
  'make me cry',
]

export default function App() {
  const { search, random, markShown, christmas, loading } = useMovieSearch()
  // Seasonal "Christmas Movies" button; auto-retires on 5 Jan 2027.
  // Hidden for now to unclutter the start screen: flip SHOW_CHRISTMAS to bring it back.
  const SHOW_CHRISTMAS = false
  const christmasOpen = SHOW_CHRISTMAS && isChristmasSeasonOpen()
  // Theme opens on local daylight (dark from sunset to sunrise); the sun chip
  // toggles it by hand from there.
  const { dark, toggle: toggleTheme } = useTheme()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Movie[]>([])
  const [hasSearched, setHasSearched] = useState(false)
  // The opening Loader counts 0 → 100% over ~2s, then flips this true; the page
  // fades in as the loader dissolves away.
  const [introDone, setIntroDone] = useState(false)
  // Touch devices (phones/tablets) get a calmer intro — one looping clip rather
  // than the flashing four-clip sequence, which mobile Safari can't play
  // reliably. Based on a coarse pointer (or a narrow screen), read once at load.
  const [mobileIntro] = useState(
    () => window.matchMedia('(max-width: 640px), (pointer: coarse)').matches,
  )
  // Flips true on the frame after mount so the header can fade in beneath the
  // loader (and then stay put at the top).
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(id)
  }, [])
  const reveal = {
    opacity: introDone ? 1 : 0,
    transition: 'opacity 0.55s ease',
    pointerEvents: introDone ? 'auto' : 'none',
  } as const
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)

  // Animated placeholder: type a mood out, pause, delete it, move to the next —
  // a lo-fi "type here" nudge. Pauses while the field is focused or has text.
  const [typed, setTyped] = useState('')
  const [caretOn, setCaretOn] = useState(true)
  const [inputFocused, setInputFocused] = useState(false)
  const animatePlaceholder = !inputFocused && query === ''

  useEffect(() => {
    const t = setInterval(() => setCaretOn(c => !c), 530)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (!animatePlaceholder) return
    let phrase = 0
    let chars = 0
    let deleting = false
    let timer: number
    const step = () => {
      const full = PLACEHOLDER_MOODS[phrase % PLACEHOLDER_MOODS.length]
      chars += deleting ? -1 : 1
      setTyped(full.slice(0, chars))
      let delay = deleting ? 28 : 60
      if (!deleting && chars === full.length) { deleting = true; delay = 1700 }
      else if (deleting && chars === 0) { deleting = false; phrase++; delay = 350 }
      timer = window.setTimeout(step, delay)
    }
    timer = window.setTimeout(step, 450)
    return () => clearTimeout(timer)
  }, [animatePlaceholder])

  const placeholder = animatePlaceholder
    ? `e.g. ${typed}${caretOn ? '▌' : ' '}`
    : 'e.g. something relaxing'

  // Mobile shows one movie at a time (a "deck" we walk through); desktop lists.
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 640px)').matches)
  const [cardIndex, setCardIndex] = useState(0)
  // Desktop: reveal 5 at a time, up to a hard cap of 30 (five "load more"s)
  const [visibleCount, setVisibleCount] = useState(5)
  // A curated, finite list (e.g. the Christmas picks) also reveals 5 at a time
  // with "load more", like any search, but isn't capped at 30: it runs to the
  // end of the list.
  const [curated, setCurated] = useState(false)
  const cap = curated ? results.length : 30
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)')
    const on = () => setIsMobile(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  // Grow the search box with its text: one line by default, taller as a long
  // query wraps. Re-measured on resize, since the wrap points move.
  useLayoutEffect(() => {
    const fit = () => {
      const el = inputRef.current
      if (!el) return
      el.style.height = 'auto'
      const borders = el.offsetHeight - el.clientHeight
      el.style.height = `${el.scrollHeight + borders}px`
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [query, isMobile])

  // After a search runs, scroll the results into view so they're seen first
  useEffect(() => {
    if (hasSearched && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [results, hasSearched])

  // Note which films have been on screen, so the next search leads with others
  useEffect(() => {
    if (!hasSearched) return
    markShown(isMobile ? results.slice(cardIndex, cardIndex + 1) : results.slice(0, visibleCount))
  }, [hasSearched, results, isMobile, cardIndex, visibleCount, markShown])

  // Advance the mobile deck; when it runs out, reshuffle and keep going
  function nextMovie() {
    const ni = cardIndex + 1
    if (ni >= results.length) {
      setResults(shuffle(results))
      setCardIndex(0)
    } else {
      setCardIndex(ni)
    }
  }

  function handleSearch(q: string) {
    const trimmed = q.trim()
    if (!trimmed) return
    setQuery(trimmed)
    const res = search(trimmed)
    const vibe = isCuratedVibeQuery(trimmed)
    setResults(res)
    setHasSearched(true)
    setCardIndex(0)
    setVisibleCount(5)
    setCurated(vibe)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Enter searches rather than adding a line (but not while an IME is composing)
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault()
    handleSearch(e.currentTarget.value)
  }

  function applyPrompt(p: string) {
    setQuery(p)
    const res = search(p)
    const vibe = isCuratedVibeQuery(p)
    setResults(res)
    setHasSearched(true)
    setCardIndex(0)
    setVisibleCount(5)
    setCurated(vibe)
  }

  // Seasonal "Christmas Movies" button → the curated holiday list, shown like a
  // search result. Bypasses search, so it surfaces the festive titles that are
  // otherwise hidden from ordinary queries.
  function showChristmas() {
    const picks = christmas()
    if (picks.length === 0) return
    setQuery('')
    setResults(picks)
    setHasSearched(true)
    setCardIndex(0)
    setVisibleCount(5)
    setCurated(true)
  }

  // "Try something else" — bring the search field back into view and focus it
  function backToSearch() {
    inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    inputRef.current?.focus({ preventScroll: true })
  }

  return (
    <>
      {/* Opening loader: numeric 0 → 100% over ~2s on the light background,
          then dissolves away to reveal the page. */}
      {!introDone && <Loader clipUrls={introClipUrls(dark, mobileIntro)} onDone={() => setIntroDone(true)} />}

      {/* The header fades in beneath the loader; its chrome (logo, countdown,
          divider) appears once the loader has finished. */}
      <div style={{ opacity: mounted ? 1 : 0, transition: 'opacity 0.5s ease' }}>
        <Header
          onHome={() => { setQuery(''); setResults([]); setHasSearched(false) }}
          dark={dark}
          onToggleTheme={toggleTheme}
          showChrome={introDone}
        />
      </div>

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', maxWidth: '720px', margin: '0 auto', width: '100%', padding: '0 24px', boxSizing: 'border-box' }}>

        {/* Hero prompt — fills the first viewport (content centred) while idle;
            compacts once results/suggestions are shown. 24px padding; the
            horizontal 24 comes from <main>. */}
        <div style={!hasSearched
          ? { flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '24px 0' }
          : { padding: isMobile ? '24px 0 40px' : '64px 0 40px' }}>
          <HeroTitle dark={dark} revealed={introDone} mobile={mobileIntro} />

          <div style={reveal}>
          <div style={{ textAlign: 'center', maxWidth: '480px', margin: '0 auto 32px' }}>
            <Text variant="body" size="xs">
              Just a tight list of pretty good movies curated by humans.
            </Text>
          </div>

          {/* Search input */}
          <div style={{ marginBottom: '24px', position: 'relative' }}>
            {/* A textarea so long queries wrap and the box grows (see `fit`).
                Pasted line breaks become spaces: it's still a one-line query. */}
            <textarea
              ref={inputRef}
              rows={1}
              value={query}
              onChange={e => setQuery(e.target.value.replace(/[\r\n]+/g, ' '))}
              onKeyDown={handleKeyDown}
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
              placeholder={placeholder}
              aria-label="What do you feel like watching?"
              enterKeyHint="search"
              className="rgm-input"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => { setQuery(''); inputRef.current?.focus() }}
                className="rgm-clear"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <path d="M2 2L10 10M10 2L2 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            )}
            <button
              type="button"
              aria-label="Find a film"
              onClick={() => handleSearch(query)}
              disabled={loading || !query.trim()}
              className={`rgm-submit${query.trim() ? ' is-active' : ''}`}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <circle cx="7" cy="7" r="5.25" stroke="currentColor" strokeWidth="1.5" />
                <path d="M11 11L14.5 14.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          {/* Submit — the primary "find a film" action now lives as the search icon
              inside the input above. Here: the seasonal Christmas shortcut,
              then "Surprise me" as the secondary button. */}
          <div style={isMobile
            ? { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', width: '100%' }
            : { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '20px' }}>
            {/* Seasonal: a festive shortcut to the curated Christmas list.
                Renders only while isChristmasSeasonOpen() — auto-retires 5 Jan 2027. */}
            {christmasOpen && (
              <Button
                variant="primary"
                onClick={showChristmas}
                disabled={loading}
                className="rgm-btn-christmas text-xs tracking-widest uppercase justify-center"
                style={{ width: isMobile ? '100%' : undefined }}
              >
                <span aria-hidden>🎄</span> Pretty Good Christmas Movies
              </Button>
            )}

            <button
              type="button"
              className="rgm-btn-secondary"
              onClick={() => { setResults(random()); setQuery(''); setHasSearched(true); setCardIndex(0); setVisibleCount(5); setCurated(false) }}
              disabled={loading}
            >
              Surprise me
            </button>
          </div>
          </div>
        </div>

        {/* Suggestion prompts — shown when idle */}
        {!hasSearched && (
          <div style={{
            ...reveal,
            borderTop: '1px solid var(--divider)',
            paddingTop: '24px',
            // full-bleed: pull the top hairline out to the viewport edges,
            // then re-pad so the content stays aligned with the column
            marginLeft: 'calc(50% - 50vw)',
            marginRight: 'calc(50% - 50vw)',
            paddingLeft: 'calc(50vw - 50%)',
            paddingRight: 'calc(50vw - 50%)',
          }}>
            <p style={{ fontSize: '10px', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: '14px', textAlign: 'center' }}>
              Try asking
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center' }}>
              {PROMPTS.map(p => (
                <Button
                  key={p}
                  variant="outline"
                  onClick={() => applyPrompt(p)}
                  className="rounded-[4px]! text-xs tracking-wide text-(--muted) border-(--divider) hover:text-(--fg) px-(--space-8)! py-(--space-4)!"
                >
                  {p}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Results */}
        {hasSearched && (
          <div ref={resultsRef} style={{ borderTop: '1px solid var(--divider)', paddingTop: '8px', scrollMarginTop: '16px' }}>
            {results.length === 0 ? (
              <div style={{ padding: '48px 0', color: 'var(--muted)', fontSize: '13px', textAlign: isMobile ? 'center' : 'left' }}>
                No matches — try different words.
              </div>
            ) : isMobile ? (
              <MovieCard
                movie={results[Math.min(cardIndex, results.length - 1)]}
                onNext={results.length > 1 ? nextMovie : undefined}
              />
            ) : (
              <>
                {results.slice(0, visibleCount).map((movie, i) => (
                  <MovieResult key={movie.id} movie={movie} index={i} />
                ))}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', margin: '60px 0' }}>
                  {visibleCount < Math.min(cap, results.length) ? (
                    <button
                      type="button"
                      className="rgm-btn-ghost"
                      onClick={() => setVisibleCount(v => Math.min(v + 5, cap))}
                      style={{
                        background: 'transparent',
                        fontFamily: 'var(--font)',
                        fontSize: '12px',
                        letterSpacing: '0.15em',
                        textTransform: 'uppercase',
                        cursor: 'pointer',
                        transition: 'border-color 0.15s ease',
                      }}
                    >
                      Load more
                    </button>
                  ) : (
                    <>
                      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                        Still searching?
                      </h2>
                      <button
                        type="button"
                        className="rgm-btn-link"
                        onClick={backToSearch}
                        style={{
                          fontFamily: 'var(--font)',
                          fontSize: '12px',
                          letterSpacing: '0.15em',
                          textTransform: 'uppercase',
                          transition: 'color 0.15s ease',
                        }}
                      >
                        ↑ Try something else
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </main>

      <footer style={{ ...reveal, borderTop: '1px solid var(--divider)', padding: '32px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', marginTop: '64px', textAlign: 'center' }}>
        <p style={{ fontSize: '11px', color: 'var(--muted)', letterSpacing: '0.04em' }}>
          These are the movies I think are pretty good. Powered by my{' '}
          <a
            href="https://letterboxd.com/fediphe/"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--fg)', textDecoration: 'none', borderBottom: '1px solid var(--divider)' }}
          >
            Letterboxd
          </a>
          {' '}data. Movie data by{' '}
          <a
            href="https://www.themoviedb.org/"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--fg)', textDecoration: 'none', borderBottom: '1px solid var(--divider)' }}
          >
            TMDB
          </a>
          .
        </p>
        <p style={{ fontSize: '11px', color: 'var(--muted)', letterSpacing: '0.04em' }}>
          ©2026{' '}
          <a
            href="https://www.federicabonfanti.com/"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--fg)', textDecoration: 'none', borderBottom: '1px solid var(--divider)' }}
          >
            Federica Bonfanti
          </a>
          . All Rights reserved.
        </p>
        <a
          href="https://letterboxd.com/fediphe/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="fediphe on Letterboxd"
          style={{ display: 'block', lineHeight: 0 }}
        >
          <img
            src={asset(dark ? '/logo_dark.svg' : '/logo_light.svg')}
            alt="Letterboxd"
            width={90}
            height={83}
            style={{ height: '60px', width: 'auto', display: 'block' }}
          />
        </a>
      </footer>
    </>
  )
}
