// Preload video clips so they can play the instant their word lights up.
//
// The hero sequence flashes each clip for only a fraction of a second, so a
// clip that hasn't downloaded yet shows nothing — the word lights with no film
// behind it. That's the "first load shows no clips, but works after a couple of
// theme switches" bug: the switch is what finally warms the cache. To fix it we
// pull each clip into the browser's HTTP cache up front, before the sequence —
// and the Loader waits on this, so the opening counter reflects real loading.
//
// We warm with fetch() rather than an off-screen <video>: mobile Safari won't
// fetch or decode a video that isn't playing (it defers the network until a
// real play()), so a <video>-based preload never "completes" on iOS — the
// loader then waits out its whole timeout and still reveals with cold clips.
// A plain byte fetch is honoured on every platform and, for these small
// single-request files, is exactly what the <video> reads back from cache.
// Results are memoised per URL, so the Loader and the title don't fetch twice.

const cache = new Map<string, Promise<void>>()

function warmOne(url: string): Promise<void> {
  let p = cache.get(url)
  if (!p) {
    // Read the whole body so the response is fully cached, not just started.
    p = fetch(url)
      .then(r => r.blob())
      .then(() => undefined)
      .catch(() => undefined)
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
