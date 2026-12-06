// Step 2 of the accuracy benchmark: analyzes every game in <dir>/games.json (from
// collectAccuracyBenchmark.ts) exactly like the app's batch analysis — the shipped Stockfish
// build, the app's default depth and the same two passes (src/lib/engine/twoPass.ts) as
// captureParityFixtures.ts — and writes the raw evals to <dir>/evals/<id>.json. Games that
// already have an evals file are skipped, so an interrupted run resumes.
//
//   node scripts/analyzeAccuracyBenchmark.ts <dir> [engines=8]
//
// Next step: ACCURACY_BENCHMARK_DIR=<dir> npx vitest run src/lib/analysis/accuracyBenchmark.build.test.ts

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Chess } from 'chess.js'
import { NodeEngine } from './nodeEngine.ts'
import { secondLineCandidates } from '../src/lib/analysis/candidates.ts'
import { analyzeTwoPass } from '../src/lib/engine/twoPass.ts'
import type { EvalResult, SearchJob } from '../src/lib/engine/uci.ts'
import type { BenchmarkGame } from './collectAccuracyBenchmark.ts'

const DEPTH = 15
const dir = process.argv[2]
if (!dir) throw new Error('usage: node scripts/analyzeAccuracyBenchmark.ts <dir> [engines]')
const ENGINES = Number(process.argv[3] ?? 8)
const outDir = join(dir, 'evals')
mkdirSync(outDir, { recursive: true })

const games = Object.values(JSON.parse(readFileSync(join(dir, 'games.json'), 'utf8')) as Record<string, BenchmarkGame>)
const todo = games.filter(g => !existsSync(join(outDir, `${g.id}.json`)))
console.log(`${todo.length} of ${games.length} games to analyze`)
const engines = await Promise.all(Array.from({ length: ENGINES }, () => NodeEngine.start()))

async function runBatch(jobs: SearchJob[]): Promise<EvalResult[]> {
  const results = new Array<EvalResult>(jobs.length)
  let cursor = 0
  await Promise.all(engines.map(async engine => {
    while (cursor < jobs.length) {
      const idx = cursor++
      results[idx] = await engine.analyze(jobs[idx], DEPTH)
    }
  }))
  return results
}

for (const g of todo) {
  const chess = new Chess()
  chess.loadPgn(g.pgn)
  const sans = chess.history()
  const replay = new Chess()
  for (const san of sans) replay.move(san)
  const moves = replay.history({ verbose: true })
  const fens = [moves[0].before, ...moves.map(m => m.after)]
  const outcome = await analyzeTwoPass({
    fens,
    known: new Array<EvalResult | null>(fens.length).fill(null),
    selectCandidates: firstPass => secondLineCandidates(moves, firstPass, g.whiteElo, g.blackElo),
    runBatch,
  })
  writeFileSync(join(outDir, `${g.id}.json`), JSON.stringify({ sans, evalResults: outcome!.results }))
  console.log(`${g.id}: ${fens.length} positions`)
}
for (const engine of engines) engine.quit()
