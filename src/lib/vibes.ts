// Hand-picked adjustments to otherwise open searches: films to pull to the top,
// or to hide. The hand-picked keyword lists (calm, chaos, dark…) live in
// lib/keywords.ts.
import { makeCuratedMatcher } from './curated'

// "70s vibes" is NOT a closed list — it's the whole 1970s decade, but with these
// six pinned to the top and the over-famous ones (both Godfathers, Jaws) hidden.
// The rest of the decade still shows below the pins.
const SEVENTIES_PIN_TITLES: [string, number][] = [
  ['All That Jazz', 1979],
  ['A Woman Under the Influence', 1974],
  ['Nosferatu the Vampyre', 1979],
  ['Love and Death', 1975],
  ['Dersu Uzala', 1975],
  ['Donkey Skin', 1970],
  // added 2026-12-13 from the watched-but-unrated triage
  ['Watership Down', 1978],
  ['Network', 1976],
  ['Interiors', 1978],
]
const SEVENTIES_BLOCK_TITLES: [string, number][] = [
  ['The Godfather', 1972],
  ['The Godfather Part II', 1974],
  ['Jaws', 1975],
]

// "something italian" is NOT a closed list — it stays the Italian-language /
// Italy-made filter, but with these pinned to the top and Doctor Zhivago (an
// Italian co-production, so it leaks in via country=IT) hidden. The rest of the
// Italian catalogue (Amarcord, 8½, Umberto D.…) still shows below the pins.
const ITALIAN_PIN_TITLES: [string, number][] = [
  ['Santa Maradona', 2001],
  ['Ovosodo', 1997],
  ['Ferie d\'agosto', 1996],
  ['Bianca', 1984],
  ['Palombella rossa', 1989],
  ['La meglio gioventù', 2003],
  ['Texas', 2005],
  ['Un anno di scuola', 2025],
  ['Le città di pianura', 2025],
  // added 2026-12-13 from the watched-but-unrated triage
  ['Nirvana', 1997],
  ['La scuola', 1995],
  ['Compagni di scuola', 1988],
]
const ITALIAN_BLOCK_TITLES: [string, number][] = [
  ['Doctor Zhivago', 1965],
]

// Documentary searches: hide these (they stay in the catalogue and other lists),
// and slot Lost Soul (the Dr. Moreau doc) in at #2.
const DOCUMENTARY_BLOCK_TITLES: [string, number][] = [
  ['Imagine: John Lennon', 1988],
  ['My Mom Jayne', 2025],
  ['The Secret Life of Brian', 2007],
]
const DOCUMENTARY_SECOND_TITLES: [string, number][] = [
  ['Lost Soul: The Doomed Journey of Richard Stanley\'s Island of Dr. Moreau', 2014],
]

export const isDocumentaryBlock = makeCuratedMatcher(DOCUMENTARY_BLOCK_TITLES)
export const isDocumentarySecond = makeCuratedMatcher(DOCUMENTARY_SECOND_TITLES)
export const isSeventiesPin = makeCuratedMatcher(SEVENTIES_PIN_TITLES)
export const isSeventiesBlock = makeCuratedMatcher(SEVENTIES_BLOCK_TITLES)
export const isItalianPin = makeCuratedMatcher(ITALIAN_PIN_TITLES)
export const isItalianBlock = makeCuratedMatcher(ITALIAN_BLOCK_TITLES)
