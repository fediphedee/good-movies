import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { asset } from '../lib/asset'
import { matchKeywords } from '../lib/matchKeywords'
import type { Keyword } from '../lib/keywords'
import { isDocumentaryBlock, isDocumentarySecond, isSeventiesPin, isSeventiesBlock, isItalianPin, isItalianBlock } from '../lib/vibes'
import { selectChristmasPicks } from '../lib/christmas'

export interface Movie {
  id: string
  title: string
  year: number
  rating: number
  watchedDate: string
  letterboxdUri: string
  genres: string[]
  runtime: number | null
  synopsis: string | null
  posterPath: string | null
  director: string | null
  moods: string[]
  keywords: string[]
  moodTags: string[]
  voteCount: number | null
  popularity: number | null
  actors: string[]
  originalLanguage: string | null
  countries: string[]
}

interface MoviesData {
  movies: Movie[]
  total: number
  generated: string
}

// User input words → mood slugs
const MOOD_TRIGGERS: Record<string, string[]> = {
  // devastating
  sad: ['devastating'], cry: ['devastating'], crying: ['devastating'],
  emotional: ['devastating'], heavy: ['devastating'], heartbreak: ['devastating'],
  gutting: ['devastating'], tragic: ['devastating'], devastat: ['devastating'],
  'feel something': ['devastating'], 'want to feel': ['devastating'],
  meaningful: ['devastating', 'cerebral'], profound: ['devastating', 'cerebral'],

  // cerebral
  smart: ['cerebral'], clever: ['cerebral'], think: ['cerebral'],
  philosophical: ['cerebral'], puzzle: ['cerebral'], complex: ['cerebral'],
  mindfuck: ['cerebral'], layer: ['cerebral'], deep: ['cerebral'],
  intellectual: ['cerebral'],

  // electric
  stylish: ['electric'], cool: ['electric'], kinetic: ['electric'],
  slick: ['electric'], visual: ['electric'], energetic: ['electric'],
  exciting: ['electric'], fast: ['electric'],

  // funny-dark
  satire: ['funny-dark'], satirical: ['funny-dark'],
  absurd: ['funny-dark'], uncomfortable: ['funny-dark'],
  twisted: ['twisted', 'funny-dark'],

  // late-night
  atmospheric: ['late-night', 'gothic'], moody: ['late-night'],
  noir: ['late-night', 'tense'], '3am': ['late-night'],
  insomnia: ['late-night'], sleepless: ['late-night'], slow: ['late-night', 'languid'],
  contemplative: ['late-night', 'cerebral'],

  // warm
  nostalgic: ['warm', 'y2k'], nostalgia: ['warm', 'y2k'],
  comfort: ['warm'], comforting: ['warm'], gentle: ['warm'],
  heartwarming: ['warm'], cozy: ['warm'], hopeful: ['warm'],
  'feel-good': ['warm', 'breezy'], feelgood: ['warm', 'breezy'],

  // tense
  tense: ['tense'], suspense: ['tense'], suspenseful: ['tense'],
  gripping: ['tense'], thriller: ['tense'], intense: ['tense'],
  'edge-of-seat': ['tense'], 'edge of seat': ['tense'],
  paranoia: ['tense', 'cerebral'], paranoid: ['tense', 'cerebral'],

  // epic
  epic: ['epic'], grand: ['epic'], sweeping: ['epic'],
  historical: ['epic'], long: ['epic'], big: ['epic'],

  // "strange"/"surreal"/"weird"/"bizarre"/… now hard-filter to the curated
  // strange list (see wantsStrange), so they're no longer mood triggers.

  // sharp
  short: ['sharp'], quick: ['sharp'], tight: ['sharp'],
  '90min': ['sharp'], 'under 90': ['sharp'],

  // twisted — "shocking" now hard-filters to the chaos list (see wantsChaos)
  twist: ['twisted'], 'plot twist': ['twisted'],
  'didn\'t see it coming': ['twisted'], unpredictable: ['twisted'],
  reveal: ['twisted'],

  // gothic — "creepy" now hard-filters to the Horror genre (see wantsHorror)
  gothic: ['gothic'], unsettling: ['gothic'], dread: ['gothic'],
  horror: ['gothic', 'tense'], haunting: ['gothic'],

  // languid
  languid: ['languid'], summer: ['languid'], unhurried: ['languid'],
  talkative: ['languid'], conversation: ['languid'],
  'woody allen': ['languid', 'funny-dark'], woody: ['languid'],
  mediterranean: ['languid'], vacation: ['languid'],

  // breezy
  fun: ['breezy'], funny: ['breezy', 'funny-dark'], light: ['breezy'],
  easy: ['breezy'], laugh: ['breezy'], comedy: ['breezy'],
  romantic: ['breezy', 'warm'], romcom: ['breezy'],

  // mumblecore is a manual curated list (see lib/mumblecore.ts), not a mood —
  // "mumblecore"/"indie"/"lo-fi" hard-filter to it via wantsMumblecore below
  talking: ['languid'],
  relationship: ['devastating'], 'slice of life': ['languid'],

  // y2k (aesthetic mood — literal decade numbers are handled by parseDecade)
  y2k: ['y2k'], millennium: ['y2k'],
  retro: ['y2k', 'warm'],
}

// Genre labels → mood slugs (for "something horror", "a comedy" etc)
const GENRE_TRIGGERS: Record<string, string[]> = {
  horror: ['gothic', 'tense'],
  comedy: ['breezy', 'funny-dark'],
  romance: ['warm', 'languid'],
  drama: ['devastating', 'cerebral'],
  thriller: ['tense'],
  crime: ['tense', 'electric'],
  action: ['electric'],
  scifi: ['cerebral'],
  'sci-fi': ['cerebral'],
  animation: ['warm', 'breezy'],
  western: ['epic'],
  mystery: ['tense', 'twisted'],
}

// Broad keywords carry on past the hand-picked films: the picks come first, then
// every other film of that kind. All other keywords show only the picks.
interface Asked { documentary: boolean; comedy: boolean }
const REST_OF_KEYWORD: Record<string, (m: Movie, asked: Asked) => boolean> = {
  horror: m => m.genres.includes('Horror'),
  animation: m => m.genres.includes('Animation'),
  fantasy: m => m.genres.includes('Fantasy'),
  romantic: m => m.genres.includes('Romance'),
  space: m => hasKeyword(m, /\bspace\b/),
  queer: m => hasKeyword(m, /\b(lgbt|gay|queer|lesbian|transgender)\b/),
  // "a comedy", or funny plus something else ("scary and funny"), means any
  // comedy; just "funny" or "fun" means the light ones
  // (music documentaries count as light, but not as funny)
  funny: (m, asked) => asked.comedy || asked.documentary ? m.genres.includes('Comedy') : isFun(m),
  fun: (m, asked) => isFun(m, asked.documentary),
  festive: m => isChristmasFilm(m),
}
const hasKeyword = (m: Movie, re: RegExp) => m.keywords.some(k => re.test(k.toLowerCase()))
const isPick = (m: Movie, k: Keyword) => k.films.includes(m.id)
const fitsKeyword = (m: Movie, k: Keyword, asked: Asked) =>
  isPick(m, k) || (REST_OF_KEYWORD[k.name]?.(m, asked) ?? false)

// A query that lands only on hand-picked lists. Those are finite, so the UI
// shows them in full instead of applying the open-ended-search 30-cap.
export function isCuratedVibeQuery(query: string): boolean {
  const { wanted } = matchKeywords(query)
  return wanted.length > 0 && wanted.every(k => !REST_OF_KEYWORD[k.name])
}

function tokenize(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9\s\-']/g, ' ').split(/\s+/).filter(Boolean)
}

// Parse a requested decade from the query → its starting year (e.g. 1980), or
// null. Handles "1980s"/"1980", "80s", and written forms like "eighties".
function parseDecade(query: string): number | null {
  const q = query.toLowerCase()

  // Four-digit year, optionally with a trailing "s": 1980, 1980s, 2000s
  const m4 = q.match(/\b(?:19|20)\d{2}s?\b/)
  if (m4) return Math.floor(parseInt(m4[0], 10) / 10) * 10

  // Written decades
  const words: Record<string, number> = {
    twenties: 1920, thirties: 1930, forties: 1940, fifties: 1950,
    sixties: 1960, seventies: 1970, eighties: 1980, nineties: 1990,
    noughties: 2000, aughts: 2000,
  }
  for (const [w, d] of Object.entries(words)) if (q.includes(w)) return d

  // Two-digit shorthand: 80s, 90s, 00s, 20s (00–29 → 2000s, 30–99 → 1900s)
  const m2 = q.match(/\b(\d{2})s\b/)
  if (m2) {
    const n = parseInt(m2[1], 10)
    return n < 30 ? 2000 + n : 1900 + n
  }

  return null
}

// Fame cues → is the user asking for obscure or famous films? Multi-word cues
// are matched as phrases; single words with a word boundary (so "cult" doesn't
// hit "culture"). If the query mixes both, we treat it as ambiguous (null).
const OBSCURE_CUES = [
  'obscure', 'hidden gem', 'hidden', 'underrated', 'deep cut', 'deep-cut',
  'under the radar', 'lesser known', 'lesser-known', 'underseen', 'under-seen',
  'overlooked', 'forgotten', 'niche', 'cult', 'indie gem', 'unknown',
]
const FAMOUS_CUES = [
  'famous', 'popular', 'well known', 'well-known', 'iconic',
  'mainstream', 'blockbuster', 'everyone', 'crowd pleaser', 'crowd-pleaser',
  'beloved', 'big hit',
]

// "classic" / "old" / "vintage" → older films only (1980 or earlier).
const CLASSIC_MAX_YEAR = 1980
const wantsClassic = (q: string) => /\b(classics?|old|vintage)\b/.test(q)

// "musical" → real musicals only (Music genre or a "musical" keyword), so
// non-musical animated/Disney films don't leak in via mood.
// "documentary" / "documentaries" / "docs" / "non-fiction" → documentaries only.
// A format, not a mood: it hard-filters, and combines with whatever else is
// asked ("a music documentary", "a funny doc").
const wantsDocumentary = (q: string) => /\b(documentar(y|ies)|docs?|docu-?series|non-?fiction)\b/.test(q)

const wantsMusical = (q: string) => /\bmusicals?\b/.test(q)
const isMusical = (m: Movie) =>
  m.genres.includes('Music') || m.keywords.some(k => k.toLowerCase().includes('musical'))

// The rest of "fun" and "funny", after the picks: genuinely light films. Must be
// Comedy / Family / Music, and must NOT carry Drama, Horror or Thriller (a
// comedy-drama like The Worst Person in the World or Elizabethtown isn't "fun").
// Animation is out entirely (Watership Down, Dumbo, Song of the Sea, Nausicaä
// kept leaking in), and so are documentaries unless a doc is asked for.
const FUN_LIGHT_GENRES = new Set(['Comedy', 'Family', 'Music'])
const NOT_FUN_GENRES = new Set(['Drama', 'Horror', 'Thriller', 'Animation'])
const isFun = (m: Movie, allowDocs = false) =>
  m.genres.some(g => FUN_LIGHT_GENRES.has(g)) &&
  !m.genres.some(g => NOT_FUN_GENRES.has(g)) &&
  (allowDocs || !m.genres.includes('Documentary'))

// "happy" / "joy" / "merry" → pure comedies only: Comedy genre without Drama,
// so bittersweet dramedies don't leak into upbeat queries. Films that pass the
// genre test but are anything-but-happy are excluded by title.
const wantsPureComedy = (q: string) => /\b(happy|happiness|joy(ful)?|merry)\b/.test(q)
const PURE_COMEDY_EXCLUDE = new Set(['Southland Tales'])
const isPureComedy = (m: Movie) =>
  m.genres.includes('Comedy') && !m.genres.includes('Drama') && !PURE_COMEDY_EXCLUDE.has(m.title)

// "70s vibes" → the whole 1970s decade (parseDecade already restricts the year),
// but with the six SEVENTIES_PIN titles pulled to the top and the over-famous
// SEVENTIES_BLOCK titles hidden. Not a closed list — the rest of the decade still
// shows below the pins.
const wantsSeventiesVibes = (q: string) => /\b(70s|seventies)\s+vibes?\b/.test(q)

// Christmas films are hidden unless the query is festive or they were picked for
// the keyword that was asked for. Matched on the "christmas" keyword.
const isChristmasFilm = (m: Movie) => m.keywords.some(k => k.toLowerCase().includes('christmas'))

function matchesCue(cue: string, fullQuery: string): boolean {
  return cue.includes(' ')
    ? fullQuery.includes(cue)
    : new RegExp(`\\b${cue}\\b`).test(fullQuery)
}

function detectFame(fullQuery: string): 'obscure' | 'famous' | null {
  const obscure = OBSCURE_CUES.some(c => matchesCue(c, fullQuery))
  const famous = FAMOUS_CUES.some(c => matchesCue(c, fullQuery))
  if (obscure && !famous) return 'obscure'
  if (famous && !obscure) return 'famous'
  return null
}

// Nationality/language cues → TMDB original-language code and/or production
// country. A film matches if its language OR a production country matches, so
// "italian" catches both Italian-language films and Italy-made ones.
interface LangCue { lang?: string; country?: string }
const LANGUAGE_TRIGGERS: Record<string, LangCue> = {
  italian: { lang: 'it', country: 'IT' }, italy: { lang: 'it', country: 'IT' },
  // French films are French-language; France co-produces a lot of foreign
  // cinema, so country FR is too noisy — match by language only.
  french: { lang: 'fr' }, france: { lang: 'fr' },
  anime: { lang: 'ja' }, ghibli: { lang: 'ja' },
  japanese: { lang: 'ja', country: 'JP' }, japan: { lang: 'ja', country: 'JP' },
  korean: { lang: 'ko', country: 'KR' }, korea: { lang: 'ko', country: 'KR' },
  spanish: { lang: 'es' }, spain: { lang: 'es', country: 'ES' },
  mexican: { lang: 'es', country: 'MX' }, mexico: { country: 'MX' },
  german: { lang: 'de' }, germany: { lang: 'de', country: 'DE' },
  chinese: { lang: 'zh' }, china: { lang: 'zh', country: 'CN' },
  mandarin: { lang: 'zh' }, cantonese: { lang: 'cn' },
  'hong kong': { country: 'HK' },
  hindi: { lang: 'hi' }, indian: { lang: 'hi', country: 'IN' }, india: { country: 'IN' },
  russian: { lang: 'ru' }, russia: { lang: 'ru', country: 'RU' },
  swedish: { lang: 'sv' }, sweden: { lang: 'sv', country: 'SE' },
  danish: { lang: 'da' }, denmark: { lang: 'da', country: 'DK' },
  norwegian: { lang: 'no' }, norway: { lang: 'no', country: 'NO' },
  portuguese: { lang: 'pt' }, brazilian: { lang: 'pt', country: 'BR' }, brazil: { country: 'BR' },
  polish: { lang: 'pl' }, poland: { lang: 'pl', country: 'PL' },
  iranian: { lang: 'fa', country: 'IR' }, iran: { lang: 'fa', country: 'IR' },
  greek: { lang: 'el' }, greece: { country: 'GR' },
  turkish: { lang: 'tr' }, turkey: { country: 'TR' },
  thai: { lang: 'th' }, thailand: { country: 'TH' },
  argentine: { lang: 'es', country: 'AR' }, argentina: { country: 'AR' },
  british: { country: 'GB' }, english: { lang: 'en' }, american: { country: 'US' },
}

// Collect requested languages + countries from the query.
function detectLangCountry(tokens: string[], fullQuery: string) {
  const langs = new Set<string>()
  const countries = new Set<string>()
  const add = (cue: LangCue) => {
    if (cue.lang) langs.add(cue.lang)
    if (cue.country) countries.add(cue.country)
  }
  for (const token of tokens) if (LANGUAGE_TRIGGERS[token]) add(LANGUAGE_TRIGGERS[token])
  for (const [phrase, cue] of Object.entries(LANGUAGE_TRIGGERS)) {
    if (phrase.includes(' ') && fullQuery.includes(phrase)) add(cue)
  }
  return { langs, countries }
}

// Theme/subject cues → the TMDB keyword to hard-filter on. Curated from the
// library's actual top keywords so matches are clean (no credits-stinger noise).
const THEME_TRIGGERS: Record<string, string> = {
  murder: 'murder', killing: 'murder',
  revenge: 'revenge',
  heist: 'heist',
  space: 'space',
  'coming of age': 'coming of age', 'coming-of-age': 'coming of age',
  superhero: 'superhero', superheroes: 'superhero',
  lgbt: 'lgbt', gay: 'gay', lesbian: 'lgbt', queer: 'lgbt',
  dystopia: 'dystopia', dystopian: 'dystopia',
  witch: 'witch', witches: 'witch',
  vampire: 'vampire', vampires: 'vampire',
  zombie: 'zombie', zombies: 'zombie',
  alien: 'alien', aliens: 'alien',
  'time travel': 'time travel',
  'high school': 'high school',
  wedding: 'wedding', weddings: 'wedding',
  'road trip': 'road trip', 'road movie': 'road trip',
  magic: 'magic', magical: 'magic',
  obsession: 'obsession',
  infidelity: 'infidelity', affair: 'infidelity', cheating: 'infidelity',
  'serial killer': 'serial killer',
  'mental illness': 'mental illness',
  addiction: 'drugs', drugs: 'drugs',
  pregnancy: 'pregnancy', pregnant: 'pregnancy',
  biography: 'biography', biopic: 'biography',
  friendship: 'friendship',
  'new york': 'new york city',
  paris: 'paris, france',
  london: 'london, england',
  wwii: 'world war ii', 'world war': 'world war',
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Collect requested theme keywords from the query.
function detectThemes(fullQuery: string): Set<string> {
  const out = new Set<string>()
  for (const [cue, keyword] of Object.entries(THEME_TRIGGERS)) {
    if (matchesCue(cue, fullQuery)) out.add(keyword)
  }
  return out
}

// Black-and-white request → hard-filter to films tagged with the TMDB
// "black and white" keyword.
const BW_CUES = ['black and white', 'black & white', 'black-and-white', 'b&w', 'b & w', 'b and w', 'monochrome']
function wantsBlackAndWhite(fullQuery: string): boolean {
  return BW_CUES.some(c => fullQuery.includes(c))
}

// Everyday words that say nothing about a film. Without this, "something good"
// would favour anyone called Goodman.
const FILLER_WORDS = new Set([
  'a', 'an', 'the', 'and', 'for', 'with', 'from', 'that', 'this', 'some', 'something', 'anything',
  'movie', 'movies', 'film', 'films', 'watch', 'watching', 'tonight', 'want', 'feel', 'feels', 'feeling',
  'like', 'make', 'makes', 'good', 'great', 'best', 'really', 'very', 'not', 'but', 'seen', 'haven\'t',
])

// How well a film matches the words of a search (leaving out the ones that led to
// a hand-picked keyword). Star ratings deliberately play
// no part: they decide which films get in (3 and up), not where they appear.
// Films with the same score are shuffled in search().
function scoreMovie(movie: Movie, query: string, moodCues: string[][]): number {
  let score = 0
  const names = [movie.director, ...movie.actors].filter(Boolean).join(' | ').toLowerCase()
  const keywordsLower = movie.keywords.map(k => k.toLowerCase())
  const genresLower = movie.genres.map(g => g.toLowerCase())

  // Mood match — primary signal. One word can map to several moods; any of them
  // will do, so films with all of them don't always come out on top.
  for (const moods of moodCues) {
    if (moods.some(mood => movie.moods.includes(mood))) score += 4
  }

  // Cast / director / genre / keyword match (film titles intentionally
  // excluded). Each word counts once, at its strongest. Words that already
  // filter the results (decades, countries, themes) don't count again.
  for (const token of new Set(tokenize(query))) {
    if (token.length < 3 || FILLER_WORDS.has(token) || /^\d/.test(token)) continue
    if (LANGUAGE_TRIGGERS[token] || THEME_TRIGGERS[token]) continue
    if (new RegExp(`\\b${escapeRegex(token)}\\b`).test(names)) score += 3
    else if (genresLower.some(g => g.includes(token))) score += 2
    else if (keywordsLower.some(k => k.includes(token))) score += 1
  }

  // Runtime cues
  const fullQuery = query.toLowerCase()
  if (/\bshort\b|\bquick\b|under 90|90 min/.test(fullQuery) && movie.runtime && movie.runtime < 90) score += 3
  if (/\blong\b|\bepic\b/.test(fullQuery) && movie.runtime && movie.runtime > 150) score += 2

  return score
}

// A fair shuffle. (Sorting by `Math.random() - 0.5` isn't one: it leaves films
// near where they started, and movies.json starts with the 5★ ones.)
export function shuffle<T>(items: T[]): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function useMovieSearch() {
  const [allMovies, setAllMovies] = useState<Movie[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(asset('/movies.json'))
      .then(r => r.json())
      .then((data: MoviesData) => { setAllMovies(data.movies); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  // Strict-edge fame thresholds: bottom 15% of vote counts = obscure ceiling,
  // top 15% = famous floor. Computed from the collection so it stays adaptive.
  const fame = useMemo(() => {
    const counts = allMovies
      .map(m => m.voteCount)
      .filter((v): v is number => typeof v === 'number')
      .sort((a, b) => a - b)
    if (counts.length < 20) return null
    const at = (p: number) => counts[Math.floor((counts.length - 1) * p)]
    return { obscureMax: at(0.15), famousMin: at(0.85) }
  }, [allMovies])

  // Which films have been on screen since the page loaded, and in which search.
  // Among equal matches, films not shown yet come first, then the ones shown
  // longest ago.
  const shownIn = useRef(new Map<string, number>())
  const searchCount = useRef(0)
  const markShown = useCallback((movies: Movie[]) => {
    for (const m of movies) shownIn.current.set(m.id, searchCount.current)
  }, [])
  const lastShown = (m: Movie) => shownIn.current.get(m.id) ?? 0

  const run = useCallback((query: string, useKeywords: boolean): Movie[] => {
    const fullQuery = query.toLowerCase()
    // Hand-picked keywords first; the rest of the query goes through the
    // automatic moods, themes and genres below.
    const { wanted, unwanted, rest } = useKeywords ? matchKeywords(query) : { wanted: [], unwanted: [], rest: fullQuery }
    const tokens = tokenize(rest)
    const decade = parseDecade(query)
    const wantFame = fame ? detectFame(rest) : null
    const { langs, countries } = detectLangCountry(tokenize(query), fullQuery)
    const bw = wantsBlackAndWhite(fullQuery)
    const themes = detectThemes(rest)
    const classic = wantsClassic(rest)
    const documentary = wantsDocumentary(fullQuery)
    const asked: Asked = { documentary, comedy: wanted.length > 1 || /\bcomed(y|ies)\b/.test(fullQuery) }
    const keywordsMet = (m: Movie) => wanted.filter(k => fitsKeyword(m, k, asked)).length
    const musical = wantsMusical(fullQuery)
    const pureComedy = wantsPureComedy(rest)
    const seventies = wantsSeventiesVibes(fullQuery)
    // "something italian" → the Italian-language filter is active (langs has 'it');
    // pin the curated picks to the top and block the Zhivago co-production leak.
    const italian = langs.has('it')
    // "…I haven't seen" → surface obscure picks first (ascending popularity)
    const obscureFirst = /haven'?t\s+(seen|watched|heard)|never\s+seen|unseen|underseen/.test(fullQuery)
    const targetMoods = new Set<string>()
    const moodCues: string[][] = [] // the same moods, kept per word that asked for them

    // Map query words → moods
    for (const token of tokens) {
      const m = MOOD_TRIGGERS[token]
      if (m) { m.forEach(x => targetMoods.add(x)); moodCues.push(m) }
      const g = GENRE_TRIGGERS[token]
      if (g) { g.forEach(x => targetMoods.add(x)); moodCues.push(g) }
    }

    // Also check multi-word phrases
    for (const [phrase, moods] of Object.entries(MOOD_TRIGGERS)) {
      if (phrase.includes(' ') && rest.includes(phrase)) {
        moods.forEach(x => targetMoods.add(x))
        moodCues.push(moods)
      }
    }

    const anyMatch = allMovies
      .filter(m => m.rating >= 3)
      .filter(m => decade === null || Math.floor(m.year / 10) * 10 === decade)
      .filter(m => {
        if (langs.size === 0 && countries.size === 0) return true
        return (m.originalLanguage !== null && langs.has(m.originalLanguage)) ||
          m.countries.some(c => countries.has(c))
      })
      .filter(m => {
        if (!wantFame || !fame) return true
        if (typeof m.voteCount !== 'number') return false
        return wantFame === 'obscure'
          ? m.voteCount <= fame.obscureMax
          : m.voteCount >= fame.famousMin
      })
      .filter(m => !bw || m.keywords.some(k => k.toLowerCase().includes('black and white')))
      // classic = 1980 or earlier
      .filter(m => !classic || m.year <= CLASSIC_MAX_YEAR)
      .filter(m => !documentary || (m.genres.includes('Documentary') && !isDocumentaryBlock(m.title, m.year)))
      // Any of the keywords will do for now; see `matches` below
      .filter(m => wanted.length === 0 || keywordsMet(m) > 0)
      .filter(m => !unwanted.some(k => fitsKeyword(m, k, asked)))
      .filter(m => !isChristmasFilm(m) || wanted.some(k => k.name === 'festive' || isPick(m, k)))
      // "musical" → real musicals only
      .filter(m => !musical || isMusical(m))
      // "happy" / "joy" / "merry" → pure comedies only (no Drama)
      .filter(m => !pureComedy || isPureComedy(m))
      // "70s vibes" hides the over-famous titles (both Godfathers, Jaws)
      .filter(m => !seventies || !isSeventiesBlock(m.title, m.year))
      // "something italian" hides Doctor Zhivago (leaks in as an Italian co-production)
      .filter(m => !italian || !isItalianBlock(m.title, m.year))
      .filter(m => {
        if (themes.size === 0) return true
        return m.keywords.some(k => {
          const kl = k.toLowerCase()
          return [...themes].some(t => new RegExp(`\\b${escapeRegex(t)}\\b`).test(kl))
        })
      })
      // With a hand-picked keyword, moods only affect the order: the list is the filter
      .filter(m => wanted.length > 0 || targetMoods.size === 0 || m.moods.some(mood => targetMoods.has(mood)))

    // Asked for two things at once ("queer romance")? Show only films that are
    // both, unless there are too few to fill a page: then they just come first.
    const both = anyMatch.filter(m => keywordsMet(m) === wanted.length)
    const matches = both.length >= 5 ? both : anyMatch

    // Best match first; equal matches are shuffled, with recently shown films
    // last. "…I haven't seen" goes by how few people have seen a film instead.
    // Films that fit more of the keywords lead, and within a broad keyword the picks
    // come before the rest unless other words in the query say otherwise.
    searchCount.current++
    const scoreOf = (m: Movie) =>
      scoreMovie(m, rest, moodCues) +
      keywordsMet(m) * 20 +
      (wanted.some(k => isPick(m, k)) ? 1 : 0)
    const ordered = shuffle(matches)
      .map(m => ({ movie: m, score: scoreOf(m), shown: lastShown(m) }))
      .sort((a, b) => obscureFirst
        ? (a.shown - b.shown) || ((a.movie.voteCount ?? Infinity) - (b.movie.voteCount ?? Infinity) || 0)
        : (b.score - a.score) || (a.shown - b.shown))
      .map(({ movie }) => movie)

    // Documentaries: the pinned doc always sits second.
    if (documentary) {
      const pin = ordered.filter(m => isDocumentarySecond(m.title, m.year))
      const rest = ordered.filter(m => !isDocumentarySecond(m.title, m.year))
      if (pin.length && rest.length) return [rest[0], ...pin, ...rest.slice(1)]
    }

    // "70s vibes": pull the six pinned picks to the front, keeping the scored
    // order among them and among the rest of the decade.
    if (seventies) {
      const pins = ordered.filter(m => isSeventiesPin(m.title, m.year))
      const rest = ordered.filter(m => !isSeventiesPin(m.title, m.year))
      return [...pins, ...rest]
    }

    // "something italian": same shape — pull the curated Italian picks to the front.
    if (italian) {
      const pins = ordered.filter(m => isItalianPin(m.title, m.year))
      const rest = ordered.filter(m => !isItalianPin(m.title, m.year))
      return [...pins, ...rest]
    }

    return ordered
  }, [allMovies, fame])

  const search = useCallback((query: string): Movie[] => {
    if (!query.trim() || allMovies.length === 0) return []
    const found = run(query, true)
    // Nothing on the hand-picked list is, say, Korean: use the automatic moods
    // rather than show an empty page
    return found.length ? found : run(query, false)
  }, [allMovies, run])

  const random = useCallback((): Movie[] => {
    searchCount.current++
    const pool = allMovies.filter(m => m.rating >= 4)
    return shuffle(pool).sort((a, b) => lastShown(a) - lastShown(b))
  }, [allMovies])

  // Direct lookup by Letterboxd id (the `id` field in movies.json), for
  // curated features that pin specific films rather than searching.
  const byId = useCallback(
    (id: string): Movie | null => allMovies.find(m => m.id === id) ?? null,
    [allMovies]
  )

  // Curated, hand-ordered Christmas list (seasonal feature). Pins specific
  // films rather than searching, so it also surfaces the holiday titles that
  // are otherwise hidden from normal search.
  const christmas = useCallback(
    (): Movie[] => selectChristmasPicks(allMovies),
    [allMovies]
  )

  return { search, random, markShown, byId, christmas, loading, total: allMovies.length }
}
