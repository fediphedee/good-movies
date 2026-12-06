// Preload video clips so they can play the instant their word lights up.
//
// The hero sequence flashes each clip for only a fraction of a second, so a
// clip that hasn't decoded yet shows nothing — the word lights with no film
// behind it. That's exactly the "first load shows no clips, but works after a
// couple of theme switches" bug: the first switch is what finally warms the
// cache. To fix it we decode each clip up front (enough for its first frames)
// before the sequence — and the Loader waits on this, so the opening counter
// reflects real loading instead of a fixed timer.
//
// We warm with a throwaway <video> rather than fetch(): the player issues
// range requests, and a decoded media element is a far more reliable "ready to
// play" signal than a cached response. Results are memoised per URL, so the
// Loader and the title don't decode the same clip twice.

const cache = new Map<string, Promise<void>>()
// Hold the warming elements so the browser doesn't garbage-collect them
// mid-decode. They're tiny, detached, and muted; we never attach them.
const keep: HTMLVideoElement[] = []

function warmOne(url: string): Promise<void> {
  let p = cache.get(url)
  if (!p) {
    p = new Promise<void>(resolve => {
      if (typeof document === 'undefined') { resolve(); return }
      const v = document.createElement('video')
      v.muted = true
      v.preload = 'auto'
      // 'loadeddata' = first frame is decoded and ready to paint; that's all we
      // need for the clip to appear instantly. 'error' resolves too, so one bad
      // clip never blocks the rest.
      const done = () => {
        v.removeEventListener('loadeddata', done)
        v.removeEventListener('error', done)
        resolve()
      }
      v.addEventListener('loadeddata', done, { once: true })
      v.addEventListener('error', done, { once: true })
      v.src = url
      v.load()
      keep.push(v)
    })
    cache.set(url, p)
  }
  return p
}

// Warm every URL. Resolves when all are ready, or when `timeout` ms pass —
// whichever comes first — so a dead-slow clip never traps the page. Reports
// progress as clips finish, for the loading counter.
export function preloadVideos(
  urls: string[],
  opts: { timeout?: number; onProgress?: (done: number, total: number) => void } = {},
): Promise<void> {
  const list = [...new Set(urls)]
  const total = list.length
  if (total === 0) { opts.onProgress?.(0, 0); return Promise.resolve() }
  let done = 0
  const all = Promise.all(
    list.map(u => warmOne(u).then(() => { done += 1; opts.onProgress?.(done, total) })),
  ).then(() => undefined)
  if (!opts.timeout) return all
  return Promise.race([
    all,
    new Promise<void>(res => window.setTimeout(res, opts.timeout)),
  ])
}
