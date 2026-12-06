# Where to watch

**Status:** 🅿️ parked

Show, on each film, where it can be streamed/rented — without forcing anyone to
log in or create a profile.

## The core constraint: availability is region-locked

Streaming catalogues differ by country (a film on Netflix IT may not be on
Netflix US). So availability can only be shown *for a specific region*. The data
source (below) requires a country code and returns results per country.

## Getting the region — no login needed

IP-based detection is the right approach. Ranked by fit:

1. **Netlify edge geolocation (recommended).** We already deploy to Netlify,
   which exposes the visitor's country from their IP for free
   (`context.geo.country` in an edge function). No third-party call, no IP
   stored, privacy-friendly.
2. **Third-party geo-IP API** (ipapi.co, ipinfo.io…). Works on plain static
   hosting but adds a dependency + rate limits.
3. **Browser locale** (`navigator.language`) — weak proxy only (an Italian with
   an English browser reads as US). Fallback at best.
4. **Geolocation API** (`navigator.geolocation`) — needs a permission popup;
   more friction than IP. Avoid.

**Decision so far:** detect country at the Netlify edge, then show a small
**country selector defaulting to the detected country**, so VPN users and
travellers can override. Still zero login.

## Data source

TMDB `GET /movie/{id}/watch/providers` — powered by JustWatch, **free with the
TMDB token we already have**. Returns providers per region (flatrate / rent /
buy) plus a JustWatch deep link.

## Two things to solve

1. **Don't expose the TMDB token in the browser.** Availability changes
   constantly (titles leave services monthly), so we want a *live* lookup, not
   baked-in data that goes stale. Live lookup = call TMDB at request time behind
   a proxy. On Netlify, a tiny **edge/serverless function** proxies the TMDB
   call and injects the country — clean. On GitHub Pages (static, no server)
   we'd need an external proxy.
2. **This feature wants to live on the Netlify deploy**, not GitHub Pages — the
   static Pages build can't see IPs or hide tokens. The Netlify deploy can do
   both.

## Rough shape when built

- Netlify edge function: `/api/where-to-watch?tmdbId=…` → reads `geo.country`,
  calls TMDB watch-providers for that region, returns a trimmed list.
- UI: a "Where to watch" row on each movie card (provider logos + JustWatch
  link), with a country selector that defaults to detected region and is
  remembered (localStorage).

## Open questions

- Which deploy becomes the canonical one (Netlify vs GitHub Pages)?
- Show rent/buy or only subscription (flatrate)?
- Cache provider lookups briefly to stay within TMDB rate limits?
