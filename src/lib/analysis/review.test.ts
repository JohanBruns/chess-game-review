import { describe, it, expect } from 'vitest'
import {
  reviewHeadline,
  formatEvalBadge,
  buildLineSteps,
  buildBestPreview,
  summaryHeadline,
  explainStepMate,
} from './review'
import type { EvalResult } from '../engine/useEngine'
import type { GameSummary, PhaseGrade } from './summary'
import type { MoveClass } from './classify'

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

function gameSummary(overrides: {
  accuracy?: number | null
  classificationCounts?: Partial<Record<MoveClass, number>>
} = {}): GameSummary {
  const classificationCounts = Object.fromEntries(
    (['Book', 'Brilliant', 'Great', 'Best', 'Excellent', 'Good', 'Inaccuracy', 'Mistake', 'Blunder', 'Miss', 'Forced'] as MoveClass[])
      .map(c => [c, 0]),
  ) as Record<MoveClass, number>
  const phaseGrades: Record<'opening' | 'middlegame' | 'endgame', PhaseGrade | null> = {
    opening: null,
    middlegame: null,
    endgame: null,
  }
  return {
    accuracy: overrides.accuracy ?? null,
    phaseAccuracy: { opening: null, middlegame: null, endgame: null },
    phaseGrades,
    classificationCounts: { ...classificationCounts, ...overrides.classificationCounts },
    gameRating: null,
  }
}

function evalResult(overrides: Partial<EvalResult>): EvalResult {
  return {
    cp: null,
    mate: null,
    bestMoveSan: null,
    pv: null,
    secondBestCp: null,
    secondBestMoveSan: null,
    thirdBestCp: null,
    thirdBestMoveSan: null,
    ...overrides,
  }
}

describe('reviewHeadline', () => {
  it('flags a book move regardless of engine-best status', () => {
    expect(reviewHeadline('e4', 'Book', false)).toBe('e4 is a book move')
  })

  it('says "is best" when the played move equals the engine best', () => {
    expect(reviewHeadline('O-O', 'Blunder', true)).toBe('O-O is best')
  })

  it('keeps Brilliant/Great labels when the move is also the engine best', () => {
    // 6.Nxf7 in the Fried Liver: the engine's top move AND a Brilliant sacrifice.
    expect(reviewHeadline('Nxf7', 'Brilliant', true)).toBe('Nxf7 is a brilliant move')
    expect(reviewHeadline('Rc4', 'Great', true)).toBe('Rc4 is a great move')
  })

  it('calls the only legal move forced, although it is always the engine best too', () => {
    expect(reviewHeadline('Nxb8', 'Forced', true)).toBe('Nxb8 is forced')
  })

  it('says "is best" when classification itself is Best, even if isEnginesBest is false', () => {
    expect(reviewHeadline('Nf3', 'Best', false)).toBe('Nf3 is best')
  })

  it('renders the miss phrase', () => {
    expect(reviewHeadline('Qxg4', 'Miss', false)).toBe('Qxg4 is a miss')
  })

  it('renders the inaccuracy phrase with correct article', () => {
    expect(reviewHeadline('e4', 'Inaccuracy', false)).toBe('e4 is an inaccuracy')
  })

  it('renders the blunder phrase', () => {
    expect(reviewHeadline('d6', 'Blunder', false)).toBe('d6 is a blunder')
  })
})

describe('explainStepMate', () => {
  it('counts down White mate-in-3 as the PV is stepped through', () => {
    // 5-ply PV: Wmove1 Breply1 Wmove2 Breply2 Wmove3#
    expect(explainStepMate(3, 5, 0)).toBe(2)
    expect(explainStepMate(3, 5, 1)).toBe(2)
    expect(explainStepMate(3, 5, 2)).toBe(1)
    expect(explainStepMate(3, 5, 3)).toBe(1)
    expect(explainStepMate(3, 5, 4)).toBe(0)
  })

  it('keeps the sign for a Black mate-in-2 and never returns -0', () => {
    // 3-ply PV: Bmove1 Wreply1 Bmove2#
    expect(explainStepMate(-2, 3, 0)).toBe(-1)
    expect(explainStepMate(-2, 3, 1)).toBe(-1)
    const delivered = explainStepMate(-2, 3, 2)
    expect(delivered).toBe(0)
    expect(Object.is(delivered, -0)).toBe(false)
  })
})

describe('formatEvalBadge', () => {
  it('formats a positive cp value in pawns', () => {
    expect(formatEvalBadge(evalResult({ cp: 421 }))).toBe('+4.21')
  })

  it('formats a small negative cp value in pawns', () => {
    expect(formatEvalBadge(evalResult({ cp: -9 }))).toBe('-0.09')
  })

  it('formats a positive mate score', () => {
    expect(formatEvalBadge(evalResult({ mate: 5 }))).toBe('M5')
  })

  it('formats a negative mate score', () => {
    expect(formatEvalBadge(evalResult({ mate: -3 }))).toBe('-M3')
  })

  it('returns empty string for null result', () => {
    expect(formatEvalBadge(null)).toBe('')
  })

  it('returns 0.00 when neither cp nor mate is set', () => {
    expect(formatEvalBadge(evalResult({}))).toBe('0.00')
  })
})

describe('buildLineSteps', () => {
  it('resolves a multi-move PV into ordered steps', () => {
    const steps = buildLineSteps(START_FEN, 'e4 e5 Nf3')
    expect(steps).toHaveLength(3)
    expect(steps[0]).toMatchObject({ san: 'e4', from: 'e2', to: 'e4' })
    expect(steps[1]).toMatchObject({ san: 'e5', from: 'e7', to: 'e5' })
    expect(steps[2]).toMatchObject({ san: 'Nf3', from: 'g1', to: 'f3' })
    expect(steps[2].fen).toContain('N')
  })

  it('flags capture moves in the line', () => {
    const steps = buildLineSteps(START_FEN, 'e4 d5 exd5')
    expect(steps.map(s => s.captured)).toEqual([false, false, true])
  })

  it('stops cleanly at the first illegal SAN in the line', () => {
    const steps = buildLineSteps(START_FEN, 'e4 e5 Qh5 Ke7 Bc4 Nf6 Qxf7 illegalmove')
    expect(steps).toHaveLength(7)
    expect(steps[6].san).toBe('Qxf7+')
  })

  it('returns an empty array when pv is null', () => {
    expect(buildLineSteps(START_FEN, null)).toEqual([])
  })

  it('returns an empty array when pv is an empty string', () => {
    expect(buildLineSteps(START_FEN, '')).toEqual([])
  })
})

describe('buildBestPreview', () => {
  it('applies the best move and returns the resulting preview', () => {
    const preview = buildBestPreview(START_FEN, 'e4')
    expect(preview).toMatchObject({ san: 'e4', from: 'e2', to: 'e4' })
    expect(preview?.fen.startsWith('rnbqkbnr/pppppppp/8/8/4P3/8')).toBe(true)
  })

  it('returns null when bestSan is null', () => {
    expect(buildBestPreview(START_FEN, null)).toBeNull()
  })

  it('returns null for an illegal SAN', () => {
    expect(buildBestPreview(START_FEN, 'e5')).toBeNull()
  })
})

describe('summaryHeadline', () => {
  const brilliant = gameSummary({ classificationCounts: { Brilliant: 1, Great: 2 } })
  const great = gameSummary({ classificationCounts: { Great: 1 } })
  const accurate = gameSummary({ accuracy: 91.2 })
  const plain = gameSummary({ accuracy: 65 })

  it('speaks to the user about their own best highlight', () => {
    expect(summaryHeadline(brilliant, plain, 'white')).toBe("You found a brilliant move in this game. Let's review!")
    expect(summaryHeadline(plain, great, 'black')).toBe("You had a nice tactical find in this game. Let's review!")
    expect(summaryHeadline(accurate, plain, 'white')).toBe("You played an excellent game. Let's review!")
    expect(summaryHeadline(great, brilliant, 'white')).toBe("You had a nice tactical find in this game. Let's review!")
  })

  it("never credits the user with the opponent's highlights", () => {
    for (const opponent of [brilliant, great, accurate]) {
      expect(summaryHeadline(plain, opponent, 'white')).toBe("Let's review your game!")
      expect(summaryHeadline(opponent, plain, 'black')).toBe("Let's review your game!")
    }
  })

  it('names the side when it does not know which one the user played', () => {
    expect(summaryHeadline(brilliant, plain, null)).toBe("White found a brilliant move in this game. Let's review!")
    expect(summaryHeadline(plain, great, null)).toBe("Black had a nice tactical find in this game. Let's review!")
    expect(summaryHeadline(accurate, plain, null)).toBe("White played an excellent game. Let's review!")
  })

  it('prefers brilliant over great over accuracy across both sides', () => {
    expect(summaryHeadline(great, brilliant, null)).toBe("Black found a brilliant move in this game. Let's review!")
    expect(summaryHeadline(accurate, great, null)).toBe("Black had a nice tactical find in this game. Let's review!")
  })

  it('credits both sides when both have the same highlight', () => {
    expect(summaryHeadline(accurate, accurate, null)).toBe("Both sides played an excellent game. Let's review!")
  })

  it('falls back to the generic prompt otherwise', () => {
    expect(summaryHeadline(plain, plain, null)).toBe("Let's review your game!")
  })
})
