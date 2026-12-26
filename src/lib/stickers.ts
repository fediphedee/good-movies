import type { Movie } from '../hooks/useMovieSearch'
import { FILM_STICKERS } from './filmStickers'
import { KEYWORDS } from './keywords'
import great from '../../stickers/great.svg'
import masterpiece from '../../stickers/masterpiece.svg'
import hiddenGem from '../../stickers/hidden_gem.svg'
import absoluteGem from '../../stickers/absolute_gem.svg'
import tear from '../../stickers/tear.svg'
import extraTears from '../../stickers/extra_tears.svg'

// Width is relative to a single ticket, so they look about the same weight
// and the words on the round badges stay readable
const STICKERS = {
  great: { src: great, alt: 'Absolute cinema', scale: 1 },
  masterpiece: { src: masterpiece, alt: 'Absolute cinema, twice over', scale: 1.2 },
  hidden_gem: { src: hiddenGem, alt: 'Hidden gem', scale: 1 },
  absolute_gem: { src: absoluteGem, alt: 'Absolute cinema and a hidden gem', scale: 1.2 },
  tear: { src: tear, alt: 'Tears but happy', scale: 0.8 },
  extra_tears: { src: extraTears, alt: 'Warm tears club', scale: 0.8 },
}

// Films on the hidden gem list get that sticker unless another was picked. If
// the pick is one of the absolute cinema tickets, they get the two in one.
const HIDDEN_GEMS = new Set(KEYWORDS.find(k => k.name === 'hidden gem')?.films)

export function stickerFor(movie: Movie) {
  const gem = HIDDEN_GEMS.has(movie.id)
  const pick = FILM_STICKERS[movie.id] ?? (gem ? 'hidden_gem' : 'none')
  const name = gem && (pick === 'great' || pick === 'masterpiece') ? 'absolute_gem' : pick
  return name === 'none' ? null : STICKERS[name]
}
