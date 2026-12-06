// Seasonal "Christmas Movies" feature: a festive button that surfaces a
// hand-curated, hand-ordered list of holiday films — and automatically retires
// itself after the holidays, with no deploy needed.
import { normalizeTitle } from './curated'

// The button disappears on 5 January 2027 (local time) — i.e. it's shown
// through 4 Jan and gone from the 5th. Month is 0-indexed, so 0 = January.
const CHRISTMAS_UNTIL = new Date(2027, 0, 5)

/** Whether the Christmas button should still be shown. */
export function isChristmasSeasonOpen(now: Date = new Date()): boolean {
  return now < CHRISTMAS_UNTIL
}

// The picks, in the order they should appear. Four requested titles are not in
// the Letterboxd library yet, so they're omitted until added to movies.json:
// It's a Wonderful Life (1946), Miracle on 34th Street (1994),
// White Christmas (1954) and Meet Me in St. Louis (1944).
const CHRISTMAS_PICKS: [string, number][] = [
  ['Scrooged', 1988],
  ['The Muppet Christmas Carol', 1992],
  ['The Nightmare Before Christmas', 1993],
  ['Eyes Wide Shut', 1999],
  ['The Family Stone', 2005],
  ['Home Alone', 1990],
  ['Home Alone 2: Lost in New York', 1992],
  ["National Lampoon's Christmas Vacation", 1989],
  ['Elf', 2003],
  ['Die Hard', 1988],
  ['Little Women', 2019],
  ['Love Actually', 2003],
  ['Klaus', 2019],
  ['Tokyo Godfathers', 2003],
  ['A Little Princess', 1995],
  ['Fanny and Alexander', 1984], // library has the 1984 TV cut
]

// Resolve the curated picks against the library, keeping the curated order and
// skipping any not present. Matched on normalized title + year (±1), the same
// way the other curated lists match (see lib/curated.ts).
export function selectChristmasPicks<T extends { title: string; year: number }>(
  movies: T[]
): T[] {
  const out: T[] = []
  for (const [title, year] of CHRISTMAS_PICKS) {
    const key = normalizeTitle(title)
    const hit = movies.find(
      m => normalizeTitle(m.title) === key && Math.abs(m.year - year) <= 1
    )
    if (hit) out.push(hit)
  }
  return out
}
