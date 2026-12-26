import { KEYWORDS } from './keywords'
import type { Keyword } from './keywords'

// Finds the hand-picked keywords (lib/keywords.ts) in what someone typed.

const plain = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^a-z0-9*]+/g, ' ').trim()

// "I'd love something calm" isn't asking for a love story
const LIKING = new Set(['i', 'id', 'we', 'wed', 'would', 'really'])

// "not too sad", "nothing scary", "without the horror"
const NEGATIONS = new Set(['not', 'no', 'nothing', 'isnt', 'without', 'dont', 'never', 'less'])
const SOFTENERS = new Set(['too', 'so', 'very', 'really', 'that', 'a', 'any', 'the', 'want', 'anything', 'something'])

const PHRASES = KEYWORDS
  .flatMap(keyword => keyword.words.map(word => ({ keyword, parts: word.split(' ') })))
  // Longest first, so "slow and sad" is read whole before "sad" on its own
  .sort((a, b) => b.parts.length - a.parts.length)

// Where the phrase sits among the words, or null. A * skips any number of them.
function findPhrase(parts: string[], words: string[], from: number): number[] | null {
  const at: number[] = []
  let i = from, skipping = false
  for (const part of parts) {
    if (part === '*') { skipping = true; continue }
    if (skipping) {
      while (i < words.length && words[i] !== part) i++
      skipping = false
    }
    if (words[i] !== part) return null
    at.push(i++)
  }
  return at
}

export interface KeywordMatch {
  wanted: Keyword[]
  unwanted: Keyword[]
  // What's left once the keywords are taken out, for the rest of the search
  rest: string
}

export function matchKeywords(query: string): KeywordMatch {
  // Compare without accents, hyphens or apostrophes, but remember which typed
  // word each piece came from, so `rest` keeps the original spelling ("sci-fi")
  const typed = query.toLowerCase().split(/\s+/).filter(Boolean)
  const pieces = typed.flatMap((t, from) => plain(t).split(' ').filter(Boolean).map(word => ({ word, from })))
  const words = pieces.map(p => p.word)
  const used = new Set<number>()
  words.forEach((w, i) => { if (w === 'love' && LIKING.has(words[i - 1])) used.add(i) })
  const wanted = new Set<Keyword>(), unwanted = new Set<Keyword>()

  for (const { keyword, parts } of PHRASES) {
    for (let from = 0; from < words.length; from++) {
      const at = findPhrase(parts, words, from)
      if (!at || at.some(i => used.has(i))) continue
      let before = at[0] - 1
      while (before >= 0 && SOFTENERS.has(words[before])) before--
      const negated = before >= 0 && NEGATIONS.has(words[before])
      at.forEach(i => used.add(i))
      if (negated) { used.add(before); unwanted.add(keyword) } else wanted.add(keyword)
    }
  }
  for (const k of wanted) unwanted.delete(k)
  return { wanted: [...wanted], unwanted: [...unwanted], rest: typed.filter((_, t) => !pieces.some((p, i) => p.from === t && used.has(i))).join(' ') }
}
