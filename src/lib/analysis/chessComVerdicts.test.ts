import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { Chess, type Move } from 'chess.js'
import { buildMoveAnalyses, type MoveClass } from './classify'
import { detectOpening } from './openings'
import type { EvalResult } from '../engine/uci'
import { CHESS_COM_VERDICTS } from './__fixtures__/chessComVerdicts'

// Our special classes against chess.com's verdict for every single move of eight games — unlike
// parity.test.ts, which only knows the Brilliant/Great moves of its games. Same pipeline as
// App.tsx on frozen engine evals (`npm run capture:parity`).
//
// The counts are ratchets, not targets: a rule change may not make them worse; when it makes
// them better, tighten them. chess.com's evals of clear advantages are larger than ours, so some
// errors stay below our thresholds and a full match is out of reach with these rules.

interface Fixture {
  whiteElo: number | null
  blackElo: number | null
  sans: string[]
  evalResults: EvalResult[]
}

type Special = 'Brilliant' | 'Great' | 'Miss'

const games = Object.entries(CHESS_COM_VERDICTS).map(([id, verdicts]) => {
  const fixture = JSON.parse(
    readFileSync(new URL(`./__fixtures__/parity/${id}.json`, import.meta.url), 'utf8'),
  ) as Fixture
  const chess = new Chess()
  for (const san of fixture.sans) chess.move(san)
  const moves = chess.history({ verbose: true }) as Move[]
  const fens = [moves[0].before, ...moves.map(m => m.after)]
  const analyses = buildMoveAnalyses(
    moves, fixture.evalResults, detectOpening(fens)?.fenPly ?? 0,
    fixture.whiteElo ?? undefined, fixture.blackElo ?? undefined,
  )
  const ours = new Map(analyses.map(a => [a.moveIndex, a.classification]))
  return {
    id,
    plies: moves.map((move, i) => ({
      label: `${Math.floor(i / 2) + 1}${i % 2 === 0 ? '.' : '...'}${move.san}`,
      ours: ours.get(i),
      chessCom: verdicts.split('|')[i]?.split(' ')[0] as MoveClass | 'Tricky' | undefined,
    })),
    verdictCount: verdicts.split('|').length,
  }
})

const ourClass = (id: string, label: string) =>
  games.find(g => g.id === id)?.plies.find(p => p.label === label)?.ours

function compare(cls: Special) {
  const labels = (keep: (p: (typeof games)[number]['plies'][number]) => boolean) =>
    games.flatMap(g => g.plies.filter(keep).map(p => `${g.id} ${p.label} (${p.chessCom} / ${p.ours})`))
  return {
    hits: labels(p => p.ours === cls && p.chessCom === cls),
    extra: labels(p => p.ours === cls && p.chessCom !== cls),
    missing: labels(p => p.ours !== cls && p.chessCom === cls),
  }
}

describe('special classes vs chess.com, move by move', () => {
  it('has one verdict per ply', () => {
    for (const g of games) expect(g.verdictCount, g.id).toBe(g.plies.length)
  })

  const ratchets: Record<Special, { minHits: number; maxExtra: number }> = {
    Brilliant: { minHits: 2, maxExtra: 1 },
    Great: { minHits: 4, maxExtra: 1 },
    Miss: { minHits: 23, maxExtra: 3 },
  }
  for (const cls of ['Brilliant', 'Great', 'Miss'] as const) {
    it(`${cls}: at least ${ratchets[cls].minHits} hits, at most ${ratchets[cls].maxExtra} extra`, () => {
      const { hits, extra } = compare(cls)
      expect(hits.length, 'hits').toBeGreaterThanOrEqual(ratchets[cls].minHits)
      expect(extra.length, 'extra').toBeLessThanOrEqual(ratchets[cls].maxExtra)
    })

    // (chess.com's class / ours), so a rule change shows which moves it moves.
    it(`${cls}: comparison`, () => {
      expect(compare(cls)).toMatchSnapshot()
    })
  }
})

describe('single verdicts behind the rules', () => {
  it('a new threat ignored with the best move is Brilliant', () => {
    expect(ourClass('190986597684', '14...Bh3')).toBe('Brilliant')
  })

  it('a piece that was lost for moves, or a move that is not the best, is not', () => {
    expect(ourClass('189547222114', '24.Rc1')).not.toBe('Brilliant')
    expect(ourClass('188017195752', '34...Rb6')).not.toBe('Brilliant')
  })

  it("handing back the opponent's error is a Miss", () => {
    expect(ourClass('190986597684', '11...Qg6')).toBe('Miss')
    expect(ourClass('189920089090', '17.Kb1')).toBe('Miss')
  })

  it('walking into mate after an error stays a Blunder', () => {
    expect(ourClass('188017195752', '48...Kg4')).toBe('Blunder')
  })

  it('search noise around 0.0 is not Great', () => {
    expect(ourClass('187351960754', '6.Nf3')).not.toBe('Great')
    expect(ourClass('187351960754', '13.Ng4')).not.toBe('Great')
    expect(ourClass('190986597684', '3...Nc6')).toBe('Book')
  })
})
