import { describe, it, expect } from 'vitest'
import { Chess, type Move } from 'chess.js'
import { buildMoveAnalyses, type MoveAnalysis, type MoveClass } from './classify'
import { detectOpening } from './openings'
import { buildGameSummary } from './summary'
import { estimateGameRating } from './gameRating'
import type { EvalResult } from '../engine/uci'
import { CALIBRATION_POINTS, MODEL_ONLY_POINTS } from './__fixtures__/gameRatingCalibration'
import g188905362084 from './__fixtures__/parity/188905362084.json'
import g190986597684 from './__fixtures__/parity/190986597684.json'
import g136213844018 from './__fixtures__/parity/136213844018.json'

// Game Rating calibration against real chess.com Game Reviews (see the fixture file). Each
// point is replayed through the pipeline App.tsx runs (opening detection → buildMoveAnalyses →
// buildGameSummary with both players' Elo) on frozen engine evals.
//
// These are ratchets, not targets: every baseline below is the error measured when the point
// was added. A change to gameRating.ts or the accuracy aggregation may not make the
// calibration set worse; when it makes it better, lower the baseline to the new value.
//
// Two errors are tracked separately because they can cancel out:
// - end-to-end: our Game Rating (from our own accuracy) vs chess.com's Game Rating.
// - model only: our rating model (gameRating.ts) fed with chess.com's accuracy vs chess.com's
//   Game Rating — the error that is left once our accuracy matches chess.com's.

interface Fixture {
  id: string
  whiteElo: number | null
  blackElo: number | null
  sans: string[]
  evalResults: EvalResult[]
}

const FIXTURES: Record<string, Fixture> = {
  '188905362084': g188905362084,
  '190986597684': g190986597684,
  '136213844018': g136213844018,
}

const BASELINE = {
  gameRatingMae: 42,
  accuracyMae: 4.7, // 3.6 before 190986597684 joined (formulas unchanged)
  modelOnlyGameRatingMae: 50, // 25 before 190986597684 joined (formulas unchanged)
  forumModelOnlyGameRatingMae: 125,
}

function replay(fixture: Fixture): MoveAnalysis[] {
  const chess = new Chess()
  for (const san of fixture.sans) chess.move(san)
  const moves = chess.history({ verbose: true }) as Move[]
  const fens = [moves[0].before, ...moves.map(m => m.after)]
  const openingPly = detectOpening(fens)?.fenPly ?? 0
  return buildMoveAnalyses(
    moves, fixture.evalResults, openingPly, fixture.whiteElo ?? undefined, fixture.blackElo ?? undefined,
  )
}

const rows = CALIBRATION_POINTS.flatMap(point => {
  const fixture = FIXTURES[point.id]
  const analyses = replay(fixture)
  return (['white', 'black'] as const).map(side => {
    const playerElo = (side === 'white' ? fixture.whiteElo : fixture.blackElo) ?? undefined
    const opponentElo = (side === 'white' ? fixture.blackElo : fixture.whiteElo) ?? undefined
    const ours = buildGameSummary(analyses, side, { playerElo, opponentElo })
    const chessCom = point[side]
    return {
      label: `${point.id} ${side}`,
      chessCom,
      ours,
      modelOnlyRating: estimateGameRating({ analyses, player: side, accuracy: chessCom.accuracy, playerElo, opponentElo }),
    }
  })
})

const mae = (errors: number[]) => errors.reduce((s, e) => s + Math.abs(e), 0) / errors.length

describe('Game Rating calibration against chess.com', () => {
  it('has a frozen-eval fixture for every calibration point', () => {
    for (const point of CALIBRATION_POINTS) expect(FIXTURES[point.id], point.id).toBeDefined()
  })

  it('end-to-end Game Rating error does not exceed the baseline', () => {
    const errors = rows.map(r => r.ours.gameRating! - r.chessCom.gameRating)
    expect(mae(errors)).toBeLessThanOrEqual(BASELINE.gameRatingMae)
  })

  it('accuracy error does not exceed the baseline', () => {
    const errors = rows.map(r => r.ours.accuracy! - r.chessCom.accuracy)
    expect(mae(errors)).toBeLessThanOrEqual(BASELINE.accuracyMae)
  })

  it('rating model error (fed chess.com accuracy) does not exceed the baseline', () => {
    const errors = rows.map(r => r.modelOnlyRating! - r.chessCom.gameRating)
    expect(mae(errors)).toBeLessThanOrEqual(BASELINE.modelOnlyGameRatingMae)
  })

  // Pins the measured values so a reviewer sees the full chess.com-vs-ours comparison (and any
  // drift) in the snapshot diff, not just a pass/fail on the averages.
  it('comparison table', () => {
    const table = rows.map(r => ({
      game: r.label,
      gameRating: { chessCom: r.chessCom.gameRating, ours: r.ours.gameRating, modelOnly: r.modelOnlyRating },
      accuracy: { chessCom: r.chessCom.accuracy, ours: Math.round(r.ours.accuracy! * 10) / 10 },
      // [chess.com, ours] for every move class where the counts differ.
      countsDiff: Object.fromEntries(
        Object.entries(r.chessCom.counts)
          .filter(([cls, n]) => r.ours.classificationCounts[cls as MoveClass] !== n)
          .map(([cls, n]) => [cls, [n, r.ours.classificationCounts[cls as MoveClass]]]),
      ),
    }))
    expect(table).toMatchSnapshot()
  })
})

// Synthetic move list: `n` rated moves for White (estimateGameRating only counts them).
const ratedMoves = (n: number): MoveAnalysis[] =>
  Array.from({ length: n }, (_, i) => ({ moveIndex: i * 2, lossInWinPct: 0, classification: 'Good', accuracy: 100 }))

describe('Game Rating model vs forum-reported chess.com values (weaker evidence)', () => {
  const modelOnlyRows = MODEL_ONLY_POINTS.map(p => ({
    source: p.source,
    chessCom: p.gameRating,
    ours: estimateGameRating({
      analyses: ratedMoves(p.ratedMoves), player: 'white', accuracy: p.accuracy,
      playerElo: p.playerElo, opponentElo: p.opponentElo,
    })!,
  }))

  it('error does not exceed the baseline', () => {
    expect(mae(modelOnlyRows.map(r => r.ours - r.chessCom))).toBeLessThanOrEqual(BASELINE.forumModelOnlyGameRatingMae)
  })

  it('comparison table', () => {
    expect(modelOnlyRows).toMatchSnapshot()
  })
})
