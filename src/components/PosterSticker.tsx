import type { Movie } from '../hooks/useMovieSearch'
import { stickerFor } from '../lib/stickers'

// Sits on the poster's top-right corner, partly hanging off it. The parent must
// be position: relative and must not clip. Size and offsets: .rgm-sticker.
export function PosterSticker({ movie }: { movie: Movie }) {
  const sticker = stickerFor(movie)
  if (!sticker) return null
  return (
    <img
      className="rgm-sticker"
      src={sticker.src}
      alt={sticker.alt}
      draggable={false}
      style={{ width: `calc(var(--sticker-size) * ${sticker.scale})` }}
    />
  )
}
