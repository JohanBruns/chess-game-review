import { describe, it, expect } from 'vitest'
import type { Move } from 'chess.js'
import { readPgn } from '../pgn'
import type { EvalResult } from '../engine/uci'
import { buildMoveAnalyses, phaseAccuracy, playerAccuracy } from './classify'
import { remainingClockSeconds } from './clocks'
import { estimateGameRating } from './gameRating'
import { moveRows } from './moveDisplay'
import { extractPuzzles } from './puzzles'
import { classificationCounts } from './summary'

const ev = (cp: number, bestMoveSan: string, secondBestCp: number): EvalResult => ({
  cp, mate: null, bestMoveSan, pv: null, secondBestCp, secondBestMoveSan: null, thirdBestCp: null, thirdBestMoveSan: null,
})

// Black moves first and hangs the queen.
describe('a game from a position with Black to move', () => {
  const moves = readPgn(
    '[SetUp "1"]\n[FEN "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2"]\n\n2... Qh4 3. Nxh4 a6 4. Nf3 *',
  ).history({ verbose: true }) as Move[]
  const evals = [ev(30, 'Nc6', 180), ev(800, 'Nxh4', 60), ev(800, 'd5', 850), ev(810, 'Nf3', 800), ev(800, 'd5', 850)]
  const fens = [moves[0].before, ...moves.map(m => m.after)]
  const analyses = buildMoveAnalyses(moves, evals, 0)

  it('charges the mistake to Black', () => {
    expect(analyses.map(a => a.color)).toEqual(['b', 'w', 'b', 'w'])
    expect(analyses[0].classification).toBe('Blunder')
    expect(classificationCounts(analyses, 'black').Blunder).toBe(1)
    expect(classificationCounts(analyses, 'white').Blunder).toBe(0)
  })

  it('gives each side its own accuracy and rating', () => {
    const white = playerAccuracy(analyses, 'white')!
    const black = playerAccuracy(analyses, 'black')!
    expect(white).toBeGreaterThan(95)
    expect(black).toBeLessThan(60)
    expect(phaseAccuracy(analyses, 'white').opening).toBe(white)
    // Same accuracy (clear of a rounding step), so only the Blunder tells the two apart.
    expect(estimateGameRating({ analyses, player: 'white', accuracy: 78.5 })!)
      .toBeGreaterThan(estimateGameRating({ analyses, player: 'black', accuracy: 78.5 })!)
  })

  it('makes it a puzzle for Black', () => {
    expect(extractPuzzles(moves, fens, evals, analyses, { side: 'black' }).map(p => p.bestSan)).toEqual(['Nc6'])
    expect(extractPuzzles(moves, fens, evals, analyses, { side: 'white' })).toEqual([])
  })

  it('numbers the moves from the position on', () => {
    expect(moveRows(moves)).toEqual([
      { moveNumber: 2, whitePly: null, blackPly: 1 },
      { moveNumber: 3, whitePly: 2, blackPly: 3 },
      { moveNumber: 4, whitePly: 4, blackPly: null },
    ])
  })

  it('reads the first clock as Black\'s', () => {
    expect(remainingClockSeconds([590, 580], 1, 'black', null, 'black')).toBe(590)
    expect(remainingClockSeconds([590, 580], 1, 'white', null, 'black')).toBeNull()
    expect(remainingClockSeconds([590, 580], 2, 'white', null, 'black')).toBe(580)
  })
})

it('moveRows pairs a normal game from move 1', () => {
  expect(moveRows(readPgn('1. e4 e5 2. Nf3 *').history({ verbose: true }) as Move[])).toEqual([
    { moveNumber: 1, whitePly: 1, blackPly: 2 },
    { moveNumber: 2, whitePly: 3, blackPly: null },
  ])
})
