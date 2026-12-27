// Step 3 of the accuracy benchmark: turns the raw evals from analyzeAccuracyBenchmark.ts into
// the compact fixture src/lib/analysis/__fixtures__/accuracyBenchmark.json — per player, the
// classification and win% loss of every move (all the accuracy aggregation needs) next to
// chess.com's accuracy for that game. Runs through vitest because the opening detection imports
// JSON the Vite way; skipped in normal test runs:
//
//   ACCURACY_BENCHMARK_DIR=<dir> npx vitest run src/lib/analysis/accuracyBenchmark.build.test.ts
//
// Rebuild after a change to the engine, the analysis depth or classify.ts's loss/Book/Forced
// logic, then check accuracyBenchmark.test.ts. Changes to the aggregation alone (moveAccuracy,
// playerAccuracy) need no rebuild — that's what the benchmark measures.

import { describe, it } from 'vitest'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Chess, type Move } from 'chess.js'
import { buildMoveAnalyses, type MoveClass } from './classify'
import { detectOpening } from './openings'
import type { EvalResult } from '../engine/uci'

// One entry of games.json, as written by scripts/collectAccuracyBenchmark.ts.
interface BenchmarkGame {
  id: string
  timeClass: string
  whiteElo: number
  blackElo: number
  accuracy: { white?: number; black?: number }
}

const dir = process.env.ACCURACY_BENCHMARK_DIR
const OUT = new URL('./__fixtures__/accuracyBenchmark.json', import.meta.url)
const MIN_PLIES = 20

const CLASS_CODE: Record<MoveClass, string> = {
  Book: 'k', Brilliant: '!', Great: 'G', Best: 'B', Excellent: 'E', Good: 'g',
  Inaccuracy: 'i', Mistake: 'm', Blunder: 'X', Miss: 'x', Forced: 'f',
}

describe.skipIf(!dir)('build accuracy benchmark fixture', () => {
  it('writes accuracyBenchmark.json', { timeout: 600_000 }, () => {
    const games = JSON.parse(readFileSync(join(dir!, 'games.json'), 'utf8')) as Record<string, BenchmarkGame>
    const players: unknown[] = []
    for (const g of Object.values(games).sort((a, b) => a.id.localeCompare(b.id))) {
      const file = join(dir!, 'evals', `${g.id}.json`)
      if (!existsSync(file)) continue
      const { sans, evalResults } = JSON.parse(readFileSync(file, 'utf8')) as { sans: string[]; evalResults: EvalResult[] }
      if (sans.length < MIN_PLIES) continue
      const chess = new Chess()
      for (const san of sans) chess.move(san)
      const moves = chess.history({ verbose: true }) as Move[]
      const fens = [moves[0].before, ...moves.map(m => m.after)]
      const analyses = buildMoveAnalyses(moves, evalResults, detectOpening(fens)?.fenPly ?? 0, g.whiteElo, g.blackElo)
      for (const side of ['white', 'black'] as const) {
        const chessCom = g.accuracy[side]
        if (chessCom == null) continue
        const own = analyses.filter(a => a.moveIndex % 2 === (side === 'white' ? 0 : 1))
        players.push({
          id: g.id,
          side,
          timeClass: g.timeClass,
          elo: side === 'white' ? g.whiteElo : g.blackElo,
          chessCom,
          classes: own.map(a => CLASS_CODE[a.classification]).join(''),
          losses: own.map(a => Math.round(a.lossInWinPct * 100) / 100),
        })
      }
    }
    writeFileSync(OUT, `${JSON.stringify({
      about: 'chess.com public-API games with chess.com accuracies; per player the class code and win% loss of each own move. Built by src/lib/analysis/accuracyBenchmark.build.test.ts.',
      builtOn: new Date().toISOString().slice(0, 10),
      depth: 15,
      players,
    })}\n`)
  })
})
