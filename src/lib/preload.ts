// Preload video clips so they can play the instant their word lights up.
//
// The hero sequence flashes each clip for only a fraction of a second, so a
// clip that hasn't downloaded yet shows nothing — the word lights with no film
// behind it. That's the "first load shows no clips, but works after a theme
// switch" bug: the switch is what finally warms the cache.
//
// We used to warm with fetch(), but a <video> element requests clips with a
// `Range: bytes=0-` header and the browser serves those from a *separate* media
// cache — it will NOT reuse the plain 200 response a fetch() leaves in the HTTP
// cache. The network tab proved it: every clip was downloaded twice, once by the
// fetch (200) and again by the <video> (206), so the preload warmed a cache the
// player never read and the first run still flashed cold clips.
//
// So we warm with a real (detached) <video> instead: it issues the same ranged
// request the player will, lands in the same media cache, and decodes the first
// frame — so the on-screen element plays from cache, instantly, on the first
// run. We resolve on `loadeddata` (first frame ready). The historical reason for
// avoiding <video> was iOS deferring the network for a non-playing element; a
// muted play() nudge (immediately paused) forces the fetch and is harmless on
// desktop. Memoised per URL so the Loader and the title warm each clip once.

const cache = new Map<string, Promise<void>>()

const PER_CLIP_TIMEOUT = 6000 // a single slow clip never traps the warm

const isImage = (url: string) => /\.(jpe?g|png|webp|avif|gif)(\?|#|$)/i.test(url)

// Poster frames (the mobile hero) are images — warm them with Image()/decode()
// so they're ready to paint. A <video> warm can't load an image.
function warmImage(url: string): Promise<void> {
  return new Promise<void>(resolve => {
    if (typeof Image === 'undefined') { resolve(); return }
    const img = new Image()
    let settled = false
    const done = () => { if (!settled) { settled = true; resolve() } }
    img.onload = () => { (img.decode?.() ?? Promise.resolve()).then(done, done) }
    img.onerror = done
    img.src = url
  })
}

function warmOne(url: string): Promise<void> {
  let p = cache.get(url)
  if (!p) {
    p = isImage(url) ? warmImage(url) : new Promise<void>(resolve => {
      if (typeof document === 'undefined') { resolve(); return }
      const v = document.createElement('video')
      v.muted = true
      v.defaultMuted = true
      v.preload = 'auto'
      v.setAttribute('playsinline', '')
      // Keep it out of the layout/network-priority of the visible page.
      v.setAttribute('aria-hidden', 'true')

      let settled = false
      const finish = () => {
        if (settled) return
        settled = true
        window.clearTimeout(timer)
        v.removeEventListener('loadeddata', finish)
        v.removeEventListener('error', finish)
        // Release the element; the bytes stay in the browser's media cache.
        try { v.pause() } catch { /* ignore */ }
        v.removeAttribute('src')
        try { v.load() } catch { /* ignore */ }
        resolve()
      }

      const timer = window.setTimeout(finish, PER_CLIP_TIMEOUT)
      v.addEventListener('loadeddata', finish) // first frame decoded → cached
      v.addEventListener('error', finish)      // don't let one bad clip stall

      v.src = url
      v.load()
      // iOS won't fetch a non-playing <video>; nudge it with a muted play and
      // pause the moment it starts. Rejected autoplay (desktop policy) is fine —
      // load() alone already warms the cache there.
      const pr = v.play?.()
      if (pr && typeof pr.then === 'function') pr.then(() => v.pause()).catch(() => {})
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
