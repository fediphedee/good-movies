import type { Movie } from '../hooks/useMovieSearch'
import { FILM_STICKERS } from './filmStickers'
import { KEYWORDS } from './keywords'
import great from '../../stickers/great.svg'
import masterpiece from '../../stickers/masterpiece.svg'
import hiddenGem from '../../stickers/hidden_gem.svg'
import tear from '../../stickers/tear.svg'
import extraTears from '../../stickers/extra_tears.svg'

// Width is relative to a single ticket, so they look about the same weight
// and the words on the round badges stay readable
const STICKERS = {
  great: { src: great, alt: 'Absolute cinema', scale: 1 },
  masterpiece: { src: masterpiece, alt: 'Absolute cinema, twice over', scale: 1.2 },
  hidden_gem: { src: hiddenGem, alt: 'Hidden gem', scale: 0.86 },
  tear: { src: tear, alt: 'Tears but happy', scale: 0.8 },
  extra_tears: { src: extraTears, alt: 'Warm tears club', scale: 0.8 },
}

// Films on the hidden gem list get that sticker unless another was picked
const HIDDEN_GEMS = new Set(KEYWORDS.find(k => k.name === 'hidden gem')?.films)

export function stickerFor(movie: Movie) {
  const name = FILM_STICKERS[movie.id] ?? (HIDDEN_GEMS.has(movie.id) ? 'hidden_gem' : 'none')
  return name === 'none' ? null : STICKERS[name]
}
