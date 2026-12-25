// Re-point specific films/shows to their CORRECT TMDB entry (movie or TV) and
// re-fetch real metadata. The original enrichment (movie-only search) either
// mis-matched these or missed them (TV shows). Keyed by Letterboxd id.
// Run:  node --env-file=.env scripts/fix-records.mjs [id …]  (no ids = all)   then   npm run … tag-moods
import { readFileSync, writeFileSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const TOKEN = process.env.TMDB_TOKEN
if (!TOKEN) { console.error('Missing TMDB_TOKEN'); process.exit(1) }

// The records to fix: Letterboxd id, movie|tv, and the correct TMDB id
// (hard-coded — auto-search mis-matched the ambiguous movie titles).
const FIXES = [
  // Angels in America (2003) — the Mike Nichols HBO miniseries. Auto-search hit
  // an unrelated operatic adaptation. TV created_by is the playwright (Tony
  // Kushner), so the director is overridden to the miniseries' actual director.
  { id: '1yug', type: 'tv',    tmdbId: 11245,  director: 'Mike Nichols' },
  { id: 'jHWa', type: 'movie', tmdbId: 540709 }, // Ema (2019, Pablo Larraín)
  { id: 'nlQC', type: 'movie', tmdbId: 630240 }, // Titane (2021, Julia Ducournau)
  { id: 'TvUy', type: 'tv',    tmdbId: 277685 }, // Pee-wee as Himself (2025)
  { id: 'sG9O', type: 'tv',    tmdbId: 90972  }, // Station Eleven (2021)
  { id: 'K7fI', type: 'tv',    tmdbId: 204154 }, // Scavengers Reign (2023)
  { id: 'gACc', type: 'tv',    tmdbId: 74313  }, // Blue Planet II (2017)
  { id: '28Vi', type: 'movie', tmdbId: 1360   }, // Frida (2002, Julie Taymor)
  { id: 'kIky', type: 'movie', tmdbId: 565310 }, // The Farewell (2019, Lulu Wang)
  { id: 'IWYq', type: 'tv',    tmdbId: 114655 }, // The Curse (2023, Fielder/Safdie)
  // 2026-12-25: these carried the details of a film with a similar title
  { id: 'aSNU', type: 'movie', tmdbId: 331781 }, // Amy (2015, Asif Kapadia) — had Trainwreck's
  { id: '1WQA', type: 'movie', tmdbId: 10197  }, // Nine (2009, Rob Marshall) — had District 9's
  { id: '3EiO', type: 'movie', tmdbId: 107985 }, // The World's End (2013, Edgar Wright) — had This Is the End's
  { id: 'cSTi', type: 'movie', tmdbId: 371449 }, // Other People (2016, Chris Kelly) — had Sleeping with Other People's
  // Same mix-up; every id below is the one on the film's own Letterboxd page
  { id: '22IC', type: 'movie', tmdbId: 5708 }, // Control (2007, Anton Corbijn)
  { id: 'K5hi', type: 'movie', tmdbId: 1214554 }, // DEVO (2024, Chris Smith)
  { id: 'ppHI', type: 'tv', tmdbId: 81349, director: 'Alex Garland' }, // Devs (2020)
  { id: 'RSFM', type: 'movie', tmdbId: 1400768 }, // Enigma (2025, Zackary Drucker)
  { id: '2aLE', type: 'movie', tmdbId: 251 }, // Ghost (1990, Jerry Zucker)
  { id: 'zscS', type: 'movie', tmdbId: 940139 }, // Here (2024, Robert Zemeckis)
  { id: '1VlG', type: 'movie', tmdbId: 10806 }, // In & Out (1997, Frank Oz)
  { id: 'd6bu', type: 'movie', tmdbId: 376866 }, // Jackie (2016, Pablo Larraín)
  { id: '8qZY', type: 'movie', tmdbId: 276907 }, // Legend (2015, Brian Helgeland)
  { id: 'OLX4', type: 'movie', tmdbId: 1330409 }, // Martha (2024, R.J. Cutler)
  { id: '1IGQ', type: 'movie', tmdbId: 17431 }, // Moon (2009, Duncan Jones)
  { id: '3wPA', type: 'movie', tmdbId: 103731 }, // Mud (2012, Jeff Nichols)
  { id: '1BT4', type: 'movie', tmdbId: 21450 }, // Naked (1993, Mike Leigh)
  { id: '7DiG', type: 'movie', tmdbId: 258216 }, // Nymphomaniac: Vol. I (2013, Lars von Trier)
  { id: '1bVo', type: 'movie', tmdbId: 35791 }, // Resident Evil: Afterlife (2010, Paul W. S. Anderson)
  { id: 'f69M', type: 'movie', tmdbId: 426426 }, // Roma (2018, Alfonso Cuarón)
  { id: 'Cjym', type: 'movie', tmdbId: 1013577 }, // Sr. (2022, Chris Smith)
  { id: 'Wdtg', type: 'tv', tmdbId: 243456, director: 'Nacho Vigalondo' }, // Superstar (2025)
  { id: 'w1L6', type: 'movie', tmdbId: 848685 }, // The Beasts (2022, Rodrigo Sorogoyen)
  { id: 'awu2', type: 'movie', tmdbId: 323676 }, // The Boss (2016, Ben Falcone)
  { id: 'jTqq', type: 'movie', tmdbId: 545237 }, // The Nest (2020, Sean Durkin)
  { id: 'u0FW', type: 'tv', tmdbId: 118947, director: 'Emily Mortimer' }, // The Pursuit of Love (2021)
  { id: 'u9M8', type: 'tv', tmdbId: 80039, director: 'Barry Jenkins' }, // The Underground Railroad (2021)
  { id: '2aQO', type: 'movie', tmdbId: 219 }, // Volver (2006, Pedro Almodóvar)
  { id: 'MDaa', type: 'movie', tmdbId: 1276031 }, // Witches (2024, Elizabeth Sankey)
  { id: '1a7i', type: 'movie', tmdbId: 36658 }, // X2 (2003, Bryan Singer)
]
const only = process.argv.slice(2)

const KW_CACHE_PATH = join(root, 'data/tmdb-keywords-cache.json')
const MOVIES_PATH = join(root, 'public/movies.json')
const kwCache = existsSync(KW_CACHE_PATH) ? JSON.parse(readFileSync(KW_CACHE_PATH, 'utf8')) : {}
const data = JSON.parse(readFileSync(MOVIES_PATH, 'utf8'))

async function tmdb(path) {
  const res = await fetch(`https://api.themoviedb.org/3${path}`, {
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json' },
  })
  if (!res.ok) throw new Error(`TMDB ${res.status}: ${path}`)
  return res.json()
}

const yearOf = (r, type) => (type === 'movie' ? r.release_date : r.first_air_date)?.slice(0, 4)

async function findId(title, year, type) {
  const q = encodeURIComponent(title)
  const yearParam = type === 'movie' ? `&year=${year}` : `&first_air_date_year=${year}`
  let d = await tmdb(`/search/${type}?query=${q}${yearParam}&language=en-US`)
  if (!d.results?.length) d = await tmdb(`/search/${type}?query=${q}&language=en-US`)
  if (!d.results?.length) return null
  const exact = d.results.filter(r => yearOf(r, type) === String(year))
  return (exact.length ? exact : d.results).sort((a, b) => b.popularity - a.popularity)[0].id
}

async function fetchRecord(tmdbId, type) {
  const detail = await tmdb(`/${type}/${tmdbId}?language=en-US`)
  const kwRaw = await tmdb(`/${type}/${tmdbId}/keywords`)
  const keywords = (type === 'movie' ? kwRaw.keywords : kwRaw.results)?.map(k => k.name) || []

  let director = null
  let actors = null
  if (type === 'movie') {
    const credits = await tmdb(`/movie/${tmdbId}/credits?language=en-US`)
    director = credits.crew?.find(c => c.job === 'Director')?.name || null
    actors = credits.cast?.slice(0, 10).map(c => c.name) || []
  } else {
    director = detail.created_by?.map(c => c.name).join(', ') || null
    const credits = await tmdb(`/tv/${tmdbId}/aggregate_credits?language=en-US`)
    actors = credits.cast?.slice(0, 10).map(c => c.name) || []
  }

  return {
    tmdbId,
    synopsis: detail.overview || null,
    posterPath: detail.poster_path || null,
    genres: detail.genres?.map(g => g.name) || [],
    runtime: type === 'movie' ? (detail.runtime || null) : (detail.episode_run_time?.[0] || null),
    originalLanguage: detail.original_language ?? null,
    countries: type === 'movie'
      ? (detail.production_countries || []).map(c => c.iso_3166_1)
      : (detail.origin_country || []),
    voteCount: detail.vote_count ?? null,
    popularity: detail.popularity ?? null,
    director,
    actors,
    keywords,
  }
}

for (const { id, type, tmdbId: fixedId, director: directorOverride } of FIXES.filter(f => only.length === 0 || only.includes(f.id))) {
  const movie = data.movies.find(m => m.id === id)
  if (!movie) { console.error(`  ✗ ${id}: not found in movies.json`); continue }
  try {
    const tmdbId = fixedId || await findId(movie.title, movie.year, type)
    if (!tmdbId) { console.error(`  ✗ ${movie.title}: no ${type} match`); continue }
    const rec = await fetchRecord(tmdbId, type)
    if (directorOverride) rec.director = directorOverride
    // Patch (keep Letterboxd-authoritative title/year/rating/id/letterboxdUri)
    movie.tmdbId = rec.tmdbId
    movie.synopsis = rec.synopsis
    movie.posterPath = rec.posterPath
    movie.genres = rec.genres
    movie.runtime = rec.runtime
    movie.originalLanguage = rec.originalLanguage
    movie.countries = rec.countries
    movie.voteCount = rec.voteCount
    movie.popularity = rec.popularity
    movie.director = rec.director
    if (rec.actors) movie.actors = rec.actors
    movie.keywords = rec.keywords.slice(0, 20)
    kwCache[rec.tmdbId] = rec.keywords // full list for tag-moods to re-derive moods
    console.log(`  ✓ ${movie.title} (${movie.year}) [${type} ${tmdbId}] — ${rec.director || 'n/a'}, lang=${rec.originalLanguage}, ${rec.keywords.length} kw`)
  } catch (err) {
    console.error(`  ✗ ${movie.title}: ${err.message}`)
  }
}

writeFileSync(KW_CACHE_PATH, JSON.stringify(kwCache, null, 2))
writeFileSync(MOVIES_PATH, JSON.stringify({ ...data, generated: new Date().toISOString() }, null, 2))
console.log('\n✓ Records patched. Now run: node --env-file=.env scripts/tag-moods.mjs')
