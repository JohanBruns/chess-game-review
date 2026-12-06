import { describe, it, expect } from 'vitest'
import { moveAccuracy, playerAccuracy, type MoveAnalysis, type MoveClass } from './classify'
import benchmark from './__fixtures__/accuracyBenchmark.json'

// Game accuracy vs chess.com's own: ~800 player-games (rated 200–3000, bullet to daily) from the
// public API, with the per-move win% losses frozen from the app's analysis pipeline (built by
// scripts/collectAccuracyBenchmark.ts → analyzeAccuracyBenchmark.ts → accuracyBenchmark.build.test.ts).
// Replays only the aggregation (moveAccuracy + playerAccuracy), so it measures exactly what a
// change to the accuracy formula does to the agreement with chess.com.
//
// Ratchets: the error when the current formula was fitted. Don't loosen them; when a change
// improves the numbers, tighten them. (The former volatility-weighted + harmonic blend scored
// MAE 7.4 / bias +1.9 here.)
const BASELINE = { mae: 4.22, absBias: 0.5, within5: 0.68 }

const CLASS_BY_CODE: Record<string, MoveClass> = {
  k: 'Book', '!': 'Brilliant', G: 'Great', B: 'Best', E: 'Excellent', g: 'Good',
  i: 'Inaccuracy', m: 'Mistake', X: 'Blunder', x: 'Miss', f: 'Forced',
}

interface BenchmarkPlayer {
  id: string
  side: 'white' | 'black'
  timeClass: string
  elo: number
  chessCom: number
  classes: string
  losses: number[]
}

function ourAccuracy(p: BenchmarkPlayer): number | null {
  const analyses: MoveAnalysis[] = p.losses.map((loss, i) => ({
    moveIndex: 2 * i + (p.side === 'white' ? 0 : 1),
    lossInWinPct: loss,
    classification: CLASS_BY_CODE[p.classes[i]],
    accuracy: moveAccuracy(loss),
  }))
  return playerAccuracy(analyses, p.side)
}

const players = benchmark.players as BenchmarkPlayer[]
const errors = players.flatMap(p => {
  const ours = ourAccuracy(p)
  return ours == null ? [] : [{ p, error: ours - p.chessCom }]
})

describe('accuracy benchmark vs chess.com', () => {
  it('covers the whole rating range', () => {
    expect(errors.length).toBeGreaterThan(700)
    expect(Math.min(...players.map(p => p.elo))).toBeLessThan(400)
    expect(Math.max(...players.map(p => p.elo))).toBeGreaterThan(2800)
  })

  it('mean absolute error stays at or below the baseline', () => {
    const mae = errors.reduce((s, e) => s + Math.abs(e.error), 0) / errors.length
    expect(mae).toBeLessThanOrEqual(BASELINE.mae)
  })

  it('has no systematic bias', () => {
    const bias = errors.reduce((s, e) => s + e.error, 0) / errors.length
    expect(Math.abs(bias)).toBeLessThanOrEqual(BASELINE.absBias)
  })

  it('lands within 5 points of chess.com in most games', () => {
    const within = errors.filter(e => Math.abs(e.error) <= 5).length / errors.length
    expect(within).toBeGreaterThanOrEqual(BASELINE.within5)
  })

  it('is unbiased at every level, not just on average', () => {
    for (const [lo, hi] of [[0, 800], [800, 1600], [1600, 2400], [2400, 4000]]) {
      const band = errors.filter(e => e.p.elo >= lo && e.p.elo < hi)
      const bias = band.reduce((s, e) => s + e.error, 0) / band.length
      expect(Math.abs(bias), `${lo}–${hi}`).toBeLessThanOrEqual(2)
    }
  })
})
