# Search criteria & connections

**Status:** 🅿️ parked

Refine search with new criteria and connections. See
`src/hooks/useMovieSearch.ts` for the current engine; the inventory below is
what already exists, followed by directions to extend it.

## What exists today (quick reference)

- **Moods (soft, scored):** `MOOD_TRIGGERS` + `GENRE_TRIGGERS` map query words to
  ~15 mood slugs; moods assigned upstream by `scripts/tag-moods.mjs`.
- **Hard filters:** rating ≥ 3 floor · decade · language/country (~30
  nationalities) · obscure/famous (voteCount percentile) · classic (≤1980) ·
  horror / comedy / pure-comedy / musical · black-and-white · christmas ·
  `THEME_TRIGGERS` (~40 subject keywords).
- **Curated title lists (connections to other files):** `lib/vibes.ts`
  (calm / chaos / dark, ~80 titles) and `lib/mumblecore.ts` (~100 titles) —
  hard-filter to hand-picked titles, bypassing moods.
- **Scoring:** mood +4 · cast/director +3 · genre +2 · keyword +1 · runtime
  bands · `+rating × 0.8` ("your taste is the filter") · random jitter · must
  score > 2. "…haven't seen" → obscure-first ordering.
- **Deliberate choices:** titles are *excluded* from matching (search by vibe,
  not name); "Surprise Me" draws from rating ≥ 4.

## Directions to extend

### New filters / cues (key off existing data)
- **"Films by [director/actor]"** mode — currently director/actor only *soft*
  score (+3); a dedicated filter would make "films by Scorsese" reliable.
- **Runtime bands** — "under 2 hours", "over 3 hours" (today only short<90 /
  long>150 as soft boosts).
- **Franchise / collection** — needs TMDB `belongs_to_collection` added at
  enrich time.
- **"Recently watched"** — we store `watchedDate`; could surface recent diary
  adds.

### New connections to outside data
- **Where to watch** — see [where-to-watch.md](where-to-watch.md).
- **"More like this"** — TMDB `/movie/{id}/similar` or `/recommendations` to
  jump from one film to neighbours.
- **Trailers** — TMDB `/movie/{id}/videos` (YouTube key).

### New moods / themes / vibe-lists
- Extend `MOOD_TRIGGERS` / `THEME_TRIGGERS` dictionaries, or
- Add a new curated list (like calm/chaos/dark) for a recurring vibe.

## Open questions

- Should moods/themes combine as AND or OR when multiple are detected?
- Is a dedicated "by person" filter worth the UI, or keep it query-driven?
