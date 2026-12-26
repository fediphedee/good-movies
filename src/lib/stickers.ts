import type { Movie } from '../hooks/useMovieSearch'
import { KEYWORDS } from './keywords'
import great from '../../stickers/great.svg'
import masterpiece from '../../stickers/masterpiece.svg'
import hiddenGem from '../../stickers/hidden_gem.svg'
import tear from '../../stickers/tear.svg'
import extraTears from '../../stickers/extra_tears.svg'

// Width is relative to a single ticket, so they all look about the same weight
const STICKERS = {
  great: { src: great, alt: 'Absolute cinema', scale: 1 },
  masterpiece: { src: masterpiece, alt: 'Absolute cinema, twice over', scale: 1.2 },
  hidden_gem: { src: hiddenGem, alt: 'Hidden gem', scale: 0.66 },
  tear: { src: tear, alt: 'Sad', scale: 0.56 },
  extra_tears: { src: extraTears, alt: 'Very sad', scale: 0.7 },
}

// Hand-picked by Federica, by movie id. 'none' leaves a hidden gem without one.
const FILM_STICKERS: Record<string, keyof typeof STICKERS | 'none'> = {}

// Films on the hidden gem list get that sticker unless another was picked
const HIDDEN_GEMS = new Set(KEYWORDS.find(k => k.name === 'hidden gem')?.films)

export function stickerFor(movie: Movie) {
  const name = FILM_STICKERS[movie.id] ?? (HIDDEN_GEMS.has(movie.id) ? 'hidden_gem' : 'none')
  return name === 'none' ? null : STICKERS[name]
}
