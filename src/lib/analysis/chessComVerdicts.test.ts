import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { Chess, type Move } from 'chess.js'
import { buildMoveAnalyses, type MoveClass } from './classify'
import { detectOpening } from './openings'
import type { EvalResult } from '../engine/uci'
import { CHESS_COM_VERDICTS } from './__fixtures__/chessComVerdicts'

// Our special classes against chess.com's verdict for every single move of 29 games — unlike
// parity.test.ts, which only knows the Brilliant/Great moves of its games. Same pipeline as
// App.tsx on frozen engine evals (`npm run capture:parity`).
//
// The counts are ratchets, not targets: a rule change may not make them worse; when it makes them
// better, tighten them. They flatter the Great rule a little, because its thresholds were chosen
// on these games: fitted with one game left out at a time, it finds 44 of 78 Greats with 20 extra
// (the rule before it: 24 with 7 extra). Fitting to a handful of games does not carry over to
// others, so check a new rule on games it was not fitted to. chess.com's evals of clear advantages are larger than ours, so some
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
    Brilliant: { minHits: 10, maxExtra: 3 },
    Great: { minHits: 46, maxExtra: 12 },
    Miss: { minHits: 52, maxExtra: 26 },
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

  it('the one move that keeps an advantage is Great, with or without an error before', () => {
    expect(ourClass('188017195752', '10...Nxe5')).toBe('Great')
    expect(ourClass('189547222114', '18.Bb4')).toBe('Great')
  })

  it('after an error the best move is Great even when the alternative is nearly as good', () => {
    expect(ourClass('184611401806', '5.Qxh5')).toBe('Great')
    expect(ourClass('184266701180', '12.Bxa6')).toBe('Great')
  })

  it('a recapture is Great only if it wins more than was just lost', () => {
    expect(ourClass('188905362084', '4...Kxf7')).toBe('Great')
    expect(ourClass('189920089090', '10.Qxf3')).toBe('Great')
    expect(ourClass('189920089090', '9.gxf3')).toBe('Best')
    expect(ourClass('171655051226', '11.Qxe4')).toBe('Best')
  })

  it('the only move of a level position is just Best when the opponent did not err', () => {
    expect(ourClass('171655051226', '22...d2')).toBe('Best')
    expect(ourClass('173675004502', '24.Bxf6')).toBe('Best')
  })

  it('a best move that stays lost, or loses ground itself, is not Great', () => {
    expect(ourClass('174288505864', '11...Qxd5')).toBe('Best')
    expect(ourClass('189547222114', '25...Kb7')).toBe('Best')
  })

  it('search noise around 0.0 is not Great', () => {
    expect(ourClass('187351960754', '6.Nf3')).not.toBe('Great')
    expect(ourClass('187351960754', '13.Ng4')).not.toBe('Great')
    expect(ourClass('190986597684', '3...Nc6')).toBe('Book')
  })
})
