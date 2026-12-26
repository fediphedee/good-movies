// Turn the private keywords working file (data/keywords.html) into the list the
// site searches with (src/lib/keywords.ts). Only films Federica has put on a
// keyword are exported; suggestions still waiting for her are not.
// Run:  node scripts/export-keywords.mjs
import { readFileSync, writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import vm from 'vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const html = readFileSync(join(root, 'data/keywords.html'), 'utf8')
const movies = new Map(JSON.parse(readFileSync(join(root, 'public/movies.json'), 'utf8')).movies.map(m => [m.id, m]))

// The working file works out the related words ("energised" → lively, upbeat…),
// so run that part of it rather than keep a second copy of the rules here.
const code = html.slice(html.indexOf('const D = '), html.indexOf('/* ── Saving'))
const { keywords, words } = vm.runInNewContext(
  `${code}; keywords = D.keywords; ({ keywords, words: keywords.map(k => [...k.words, ...related(k)]) })`,
  { document: {} })

// Words the site already understood that the working file doesn't list
const EXTRA = {
  horror: ['horrors', 'scarier', 'scariest', 'frightened', 'horrifying', 'horrific', 'terrified', 'terrify', 'spook', 'halloween'],
  fun: ['light', 'light hearted'],
  funny: ['comedies'],
  romantic: ['romances', 'romcom', 'romcoms', 'rom com', 'rom coms'],
  cozy: ['feelgood'],
  festive: ['winter'],
}

const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^a-z0-9*]+/g, ' ').trim()
const q = s => `'${s.replace(/'/g, "\\'")}'`
const owner = new Map()
const out = keywords.map((k, i) => {
  // Each word leads to one keyword: the first that claims it, own words before related ones
  const own = new Set(k.words.map(plain))
  const list = [...new Set([...words[i], ...(EXTRA[k.name] ?? [])].map(plain))].filter(w => {
    const elsewhere = keywords.some(o => o !== k && o.words.map(plain).includes(w))
    if (!w || (elsewhere && !own.has(w)) || owner.has(w)) return false
    owner.set(w, k.name)
    return true
  })
  const films = k.films.filter(id => movies.has(id))
  if (films.length !== k.films.length) console.warn(`  ${k.name}: ${k.films.length - films.length} film(s) no longer in the catalogue`)
  console.log(`  ${k.name}: ${films.length} films, ${list.length} words`)
  return `  {
    name: ${q(k.name)},
    words: [${list.map(q).join(', ')}],
    films: [
${films.map(id => `      ${q(id)}, // ${movies.get(id).title} (${movies.get(id).year})`).join('\n')}
    ],
  },`
})

writeFileSync(join(root, 'src/lib/keywords.ts'), `// Hand-picked by Federica: which films each keyword leads to, and the words
// people type to get there. Generated from the private working file by
// scripts/export-keywords.mjs, so change it there rather than here.
// How they're matched and searched: lib/matchKeywords.ts

export interface Keyword {
  name: string
  words: string[] // "best * 80s": the * stands for any words in between
  films: string[] // ids in movies.json
}

export const KEYWORDS: Keyword[] = [
${out.join('\n')}
]
`)
