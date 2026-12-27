// Step 1 of the accuracy benchmark (src/lib/analysis/accuracyBenchmark.test.ts): collects rated
// chess.com games that carry chess.com's own accuracies, spread evenly over rating bands.
//
//   node scripts/collectAccuracyBenchmark.ts <dir> [gamesPerBand=30]
//
// Uses only the official public API (https://www.chess.com/news/view/published-data-api):
// country and titled-player lists for a random sample of players, then their two latest monthly
// archives. A game only has `accuracies` once someone ran Game Review on it, and only recent
// months are used because older reviews keep the accuracy of the algorithm version they were
// made with. Writes <dir>/games.json ({ [id]: game }); re-running tops it up. Requests are
// sequential (the API throttles parallel ones). Next step: analyzeAccuracyBenchmark.ts.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export interface BenchmarkGame {
  id: string
  url: string
  timeClass: string
  whiteElo: number
  blackElo: number
  accuracy: { white?: number; black?: number }
  pgn: string
}

const dir = process.argv[2]
if (!dir) throw new Error('usage: node scripts/collectAccuracyBenchmark.ts <dir> [gamesPerBand]')
const PER_BAND = Number(process.argv[3] ?? 30)
const BAND = 200
const BANDS = Array.from({ length: 14 }, (_, i) => 200 + i * BAND) // 200 … 2800+
const COUNTRIES = ['DE', 'US', 'IN', 'GB', 'FR', 'ES', 'BR', 'PH', 'RU', 'NL', 'PL', 'TR', 'IT']
const TITLES = ['GM', 'IM', 'FM', 'CM', 'NM', 'WFM', 'WIM']
const MAX_RATING_GAP = 400
const MIN_MOVES = 12

// Deterministic sampling (mulberry32), so a re-run picks the same players.
let seed = 7
function random(): number {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
function sample<T>(items: T[], n: number): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, n)
}

async function get<T>(url: string): Promise<T | null> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': 'chess-game-review accuracy benchmark' } }).catch(() => null)
    if (res?.ok) return (await res.json()) as T
    if (res && (res.status === 404 || res.status === 410)) return null
    await new Promise(r => setTimeout(r, 3000 * (attempt + 1)))
  }
  return null
}

interface ApiGame {
  url: string
  rules: string
  time_class: string
  pgn?: string
  accuracies?: { white?: number; black?: number }
  white: { rating: number }
  black: { rating: number }
}

const file = join(dir, 'games.json')
mkdirSync(dir, { recursive: true })
const games: Record<string, BenchmarkGame> = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
const bandOf = (elo: number) => BANDS[Math.max(0, Math.min(BANDS.length - 1, Math.floor((elo - 200) / BAND)))]
const counts = new Map<number, number>()
for (const g of Object.values(games)) {
  const b = bandOf((g.whiteElo + g.blackElo) / 2)
  counts.set(b, (counts.get(b) ?? 0) + 1)
}
const full = () => BANDS.every(b => (counts.get(b) ?? 0) >= PER_BAND)

const users: string[] = []
for (const c of COUNTRIES) {
  const d = await get<{ players: string[] }>(`https://api.chess.com/pub/country/${c}/players`)
  if (d) users.push(...sample(d.players, 400))
}
for (const t of TITLES) {
  const d = await get<{ players: string[] }>(`https://api.chess.com/pub/titled/${t}`)
  if (d) users.push(...sample(d.players, 150))
}
console.log(`${users.length} candidate players`)

for (const [i, user] of sample(users, users.length).entries()) {
  if (full()) break
  const archives = (await get<{ archives: string[] }>(`https://api.chess.com/pub/player/${user}/games/archives`))?.archives
  if (!archives?.length) continue
  for (const monthUrl of archives.slice(-2).reverse()) {
    const month = await get<{ games: ApiGame[] }>(monthUrl)
    let taken = 0
    for (const g of month?.games ?? []) {
      const id = g.url.split('/').pop()!
      if (g.rules !== 'chess' || !g.accuracies || !g.pgn || g.pgn.includes('[SetUp') || games[id]) continue
      if (!['bullet', 'blitz', 'rapid', 'daily'].includes(g.time_class)) continue
      const { rating: whiteElo } = g.white
      const { rating: blackElo } = g.black
      if (Math.abs(whiteElo - blackElo) > MAX_RATING_GAP) continue
      if ((g.pgn.match(/\d+\.\s/g)?.length ?? 0) < MIN_MOVES) continue
      const band = bandOf((whiteElo + blackElo) / 2)
      if ((counts.get(band) ?? 0) >= PER_BAND) continue
      games[id] = { id, url: g.url, timeClass: g.time_class, whiteElo, blackElo, accuracy: g.accuracies, pgn: g.pgn }
      counts.set(band, (counts.get(band) ?? 0) + 1)
      if (++taken >= 3) break
    }
    if (taken) break
  }
  if (i % 25 === 0) {
    writeFileSync(file, JSON.stringify(games))
    console.log(`${i}: ${Object.keys(games).length} games`, Object.fromEntries(counts))
  }
}
writeFileSync(file, JSON.stringify(games))
console.log(`done: ${Object.keys(games).length} games`, Object.fromEntries(counts))
