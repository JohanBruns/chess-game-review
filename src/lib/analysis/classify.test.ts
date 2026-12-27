import { describe, it, expect } from 'vitest'
import { Chess, type Move } from 'chess.js'
import type { EvalResult } from '../engine/useEngine'
import { winPct, classifyMove, isSacrifice, sacrificeSquares, ignoredThreatSquares, sacrificeRegained, buildMoveAnalyses, moveAccuracy, playerAccuracy, phaseAccuracy, findKeyMoments } from './classify'
import type { MoveAnalysis } from './classify'

// Minimal helpers — buildMoveAnalyses only reads .san from Move and .cp/.mate/.bestMoveSan from EvalResult
const mv = (san: string) => ({ san } as unknown as Move)

// A fake move carrying only .after (the post-move FEN) — enough to drive buildMoveAnalyses'
// phase detection (nonPawnMaterial reads the FEN's piece-placement field) without needing a
// real, legal move sequence. isForcedMove/isSacrifice both bail out safely on the missing
// .before/.piece fields, so classification falls through to the normal eval-based path.
const mvAfter = (san: string, after: string) => ({ san, after } as unknown as Move)
const HIGH_MATERIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' // 62 non-pawn
const LOW_MATERIAL_FEN = '4k3/8/8/8/8/8/8/4K3 w - - 0 1'                           // 0 non-pawn
const ev = (cp: number, bestMoveSan: string | null = null, secondBestCp: number | null = null): EvalResult => ({
  cp,
  mate: null,
  bestMoveSan,
  pv: null,
  secondBestCp,
  secondBestMoveSan: null,
  thirdBestCp: null,
  thirdBestMoveSan: null,
})

// A real board sacrifice — isSacrifice needs genuine positions.
// Nc3-d5 puts the knight en prise to ...exd5 with no recapture.
const SAC_FEN = '4k3/8/4p3/8/8/2N5/8/4K3 w - - 0 1'
const sacMv = (): Move => new Chess(SAC_FEN).move({ from: 'c3', to: 'd5' })

// A real exchange sacrifice — Ra4-c4 offers the rook to ...Nxc4 with only the
// b3-pawn recapturing (rook for knight).
const EXCH_FEN = '4k3/8/3n4/8/R7/1P6/8/4K3 w - - 0 1'
const exchMv = (): Move => new Chess(EXCH_FEN).move({ from: 'a4', to: 'c4' })

describe('winPct', () => {
  it('returns 50 at cp=0', () => {
    expect(winPct(0)).toBeCloseTo(50, 5)
  })

  it('returns >50 for positive cp', () => {
    expect(winPct(100)).toBeGreaterThan(50)
  })

  it('returns <50 for negative cp', () => {
    expect(winPct(-100)).toBeLessThan(50)
  })

  it('is symmetric: winPct(x) + winPct(-x) === 100', () => {
    expect(winPct(300) + winPct(-300)).toBeCloseTo(100, 10)
    expect(winPct(1000) + winPct(-1000)).toBeCloseTo(100, 10)
  })

  it('winPct(200) ≈ 67.6', () => {
    expect(winPct(200)).toBeCloseTo(67.6, 0)
  })

  it('winPct(1000) ≈ 97.5', () => {
    expect(winPct(1000)).toBeCloseTo(97.5, 0)
  })
})

describe('classifyMove', () => {
  it('returns Best when isEngineBestMove=true, even at loss=0', () => {
    expect(classifyMove(0, true)).toBe('Best')
  })

  it('Best has priority over any loss value', () => {
    expect(classifyMove(50, true)).toBe('Best')
  })

  it('returns Excellent for loss=0, not best move', () => {
    expect(classifyMove(0, false)).toBe('Excellent')
  })

  it('Excellent: loss exactly 2', () => {
    expect(classifyMove(2, false)).toBe('Excellent')
  })

  it('Good: loss just above 2', () => {
    expect(classifyMove(2.001, false)).toBe('Good')
  })

  it('Good: loss exactly 5', () => {
    expect(classifyMove(5, false)).toBe('Good')
  })

  it('Inaccuracy: loss just above 5', () => {
    expect(classifyMove(5.001, false)).toBe('Inaccuracy')
  })

  it('Inaccuracy: loss exactly 10', () => {
    expect(classifyMove(10, false)).toBe('Inaccuracy')
  })

  it('Mistake: loss just above 10', () => {
    expect(classifyMove(10.001, false)).toBe('Mistake')
  })

  it('Mistake: loss exactly 20', () => {
    expect(classifyMove(20, false)).toBe('Mistake')
  })

  it('Blunder: loss just above 20', () => {
    expect(classifyMove(20.001, false)).toBe('Blunder')
  })

  it('Blunder: large loss', () => {
    expect(classifyMove(100, false)).toBe('Blunder')
  })
})

describe('isSacrifice (chess.com "en prise" rule)', () => {
  it('capture of a DEFENDED lesser piece → sacrifice (queen for rook)', () => {
    // Qa3xe7+ along the diagonal: the rook is defended by the king — Kxe7
    // recaptures, the queen is given for a rook.
    const chess = new Chess('4k3/4r3/8/8/8/Q7/8/6K1 w - - 0 1')
    const move = chess.move({ from: 'a3', to: 'e7' })
    expect(isSacrifice(move)).toBe(true)
  })

  it('capture of an UNDEFENDED lesser piece → not a sacrifice', () => {
    // Qd1xd5: queen takes a rook nobody defends — pure material win, nothing invested.
    const chess = new Chess('4k3/8/8/3r4/8/8/8/3QK3 w - - 0 1')
    const move = chess.move({ from: 'd1', to: 'd5' })
    expect(isSacrifice(move)).toBe(false)
  })

  it('capture worth at least the mover → a trade, not a sacrifice', () => {
    // Ne6xd8: knight (3) wins a queen (9); Kxd8 recaptures but the net is a gain.
    const chess = new Chess('3qk3/8/4N3/8/8/8/8/4K3 w - - 0 1')
    const move = chess.move({ from: 'e6', to: 'd8' })
    expect(isSacrifice(move)).toBe(false)
  })

  it('pawn moves are never sacrifices', () => {
    // e2-e4 walks into ...dxe4 with no recapture — chess.com only counts pieces.
    const chess = new Chess('4k3/8/8/3p4/8/8/4P3/4K3 w - - 0 1')
    const move = chess.move({ from: 'e2', to: 'e4' })
    expect(isSacrifice(move)).toBe(false)
  })

  it('non-capture onto a square defended as often as an equal piece attacks it → not a sacrifice', () => {
    // Sveshnikov Sicilian: 9.Nd5 lands the knight on a square attacked by ...Nf6
    // but defended by White's e4 pawn — a normal supported move, not a sacrifice.
    const chess = new Chess()
    for (const san of ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6', 'Bg5', 'a6', 'Na3', 'b5']) {
      chess.move(san)
    }
    const move = chess.move('Nd5')
    expect(isSacrifice(move)).toBe(false)
  })

  it('non-capture onto a square genuinely undefended → sacrifice', () => {
    // White Nc3-d5: attacked by Black's e6 pawn, no White piece defends d5.
    const chess = new Chess(SAC_FEN)
    const move = chess.move({ from: 'c3', to: 'd5' })
    expect(isSacrifice(move)).toBe(true)
  })

  it('defended piece attacked by a CHEAPER piece → sacrifice (no SEE netting of the recapture)', () => {
    // Nc3-d5 defended by the c4 pawn but attacked by ...exd5: knight for pawn after cxd5.
    // chess.com counts it (15.Bxh6 gxh6 Qxh6 was Brilliant in a reviewed game).
    const chess = new Chess('4k3/8/4p3/8/2P5/2N5/8/4K3 w - - 0 1')
    const move = chess.move({ from: 'c3', to: 'd5' })
    expect(isSacrifice(move)).toBe(true)
  })

  it('a piece hanging for its full value that grabs a pawn on the way down → still a sacrifice (Fried-Liver Nxf7)', () => {
    // Ng5 is en prise to ...Qxg5. Instead it plays Nxf7, where only the king can take it —
    // the sacrifice chess.com marks Brilliant in the Fried Liver.
    const chess = new Chess('3qk3/5p2/8/6N1/8/8/8/4K3 w - - 0 1')
    const move = chess.move({ from: 'g5', to: 'f7' })
    expect(isSacrifice(move)).toBe(true)
  })

  it('giving back material to save an attacked piece of equal value → not a sacrifice (19...Rxe6)', () => {
    // The e6-knight forks the d8-rook; ...Rxe6 lets Rxe6 recapture, but it only trades the rook
    // that was lost anyway for the knight.
    const chess = new Chess('3rr1k1/8/4N3/8/8/8/8/4R1K1 b - - 0 1')
    const move = chess.move({ from: 'e8', to: 'e6' })
    expect(isSacrifice(move)).toBe(false)
  })

  it('abandoning the defense of ANOTHER piece → not a sacrifice (only the moved piece counts)', () => {
    // Bd4 is the only defender of Ne5, which ...Re7 attacks. Bd4-b6 leaves the knight
    // to ...Rxe5 — chess.com never called such a move Brilliant in the reviewed games.
    const chess = new Chess('7k/4r3/8/4N3/3B4/8/8/6K1 w - - 0 1')
    const move = chess.move({ from: 'd4', to: 'b6' })
    expect(isSacrifice(move)).toBe(false)
  })

  it('a piece that cannot legally be taken is not en prise (discovered check, 29...Bg3+)', () => {
    // Bh2-f4 uncovers the h1-rook's check on the h8-king, so ...exf4 is illegal.
    const discovered = new Chess('7k/8/8/4p3/8/8/7B/K6R w - - 0 1').move({ from: 'h2', to: 'f4' })
    expect(isSacrifice(discovered)).toBe(false)
    // Without the rook behind it, the same move simply hangs the bishop.
    const plain = new Chess('7k/8/8/4p3/8/8/7B/K7 w - - 0 1').move({ from: 'h2', to: 'f4' })
    expect(isSacrifice(plain)).toBe(true)
  })
})

describe('sacrificeRegained', () => {
  // ...Rxc2 offers the rook to Kxc2, but ...Bxa1 wins the a1-rook straight back.
  const FEN = '2r3k1/8/5b2/8/8/8/2P5/RK6 b - - 0 1'
  const rxc2 = () => new Chess(FEN).move({ from: 'c8', to: 'c2' })

  it('true when the engine line wins the material straight back (a desperado, not a sac)', () => {
    expect(sacrificeRegained(rxc2(), 'Kxc2 Bxa1 Kb3', ['c2'])).toBe(true)
  })

  it('false when the mover stays behind in material', () => {
    expect(sacrificeRegained(rxc2(), 'Kxc2 Kf7 Kb3', ['c2'])).toBe(false)
  })

  it('false when the reply declines the offer (the sacrifice still stands)', () => {
    expect(sacrificeRegained(rxc2(), 'Kb2 Rc8 Ka2', ['c2'])).toBe(false)
  })

  it('false without an engine line', () => {
    expect(sacrificeRegained(rxc2(), null, ['c2'])).toBe(false)
  })

  // 10...Bxh2+ (147779282758, Brilliant on chess.com) uncovers the d8-rook against the queen.
  // The engine shows the combination in either order — both must leave the sacrifice standing.
  const BXH2_FEN = '3r1rk1/ppp1qppp/2nb1n2/1N6/6b1/4PN2/PPP1BPPP/R1BQ1RK1 b - - 10 10'
  const bxh2 = () => new Chess(BXH2_FEN).move({ from: 'd6', to: 'h2' })

  it('false while the opponent keeps taking pieces: the second bishop goes first', () => {
    expect(sacrificeRegained(bxh2(), 'Kxh2 Bxf3 gxf3 Rxd1 Rxd1', ['h2'])).toBe(false)
  })

  it('false while the opponent keeps taking pieces: the queen falls first, for a rook', () => {
    expect(sacrificeRegained(bxh2(), 'Kxh2 Rxd1 Rxd1 a6 Nc3', ['h2'])).toBe(false)
  })

  it('true when the piece comes straight back and only a pawn drops afterwards (10...Nf4)', () => {
    // 171330597782: 11.Nxf4 exf4 12.Bxf4 trades knights and wins a pawn — no Brilliant on chess.com.
    const nf4 = new Chess('r1b4r/ppp2k1p/2n3p1/2bnp3/2P5/3P4/PP2NPPP/RNB1K2R b KQ - 0 10').move({ from: 'd5', to: 'f4' })
    expect(sacrificeRegained(nf4, 'Nxf4 exf4 Bxf4 Rd8 Be3', ['f4'])).toBe(true)
  })

  it('true when the engine line ends right after the piece is won back', () => {
    expect(sacrificeRegained(rxc2(), 'Kxc2 Bxa1', ['c2'])).toBe(true)
  })
})

describe('sacrificeSquares', () => {
  it('returns the offered square for a real sacrifice', () => {
    const move = new Chess(SAC_FEN).move({ from: 'c3', to: 'd5' })
    expect(sacrificeSquares(move)).toContain('d5')
  })

  it('returns empty for a clean capture (no material given up)', () => {
    // Qd1xd5: queen takes an undefended rook — pure win, nothing offered.
    const chess = new Chess('4k3/8/8/3r4/8/8/8/3QK3 w - - 0 1')
    const move = chess.move({ from: 'd1', to: 'd5' })
    expect(sacrificeSquares(move)).toEqual([])
  })

  it('isSacrifice agrees with sacrificeSquares being non-empty', () => {
    const sac = new Chess(SAC_FEN).move({ from: 'c3', to: 'd5' })
    expect(isSacrifice(sac)).toBe(sacrificeSquares(sac).length > 0)
  })
})

describe('classifyMove — Brilliant', () => {
  it('fires: sacrifice, small loss, not trivially won, not lost afterward', () => {
    // winPctBefore=67.62 (cp=200), loss=1 → winPctAfter=66.62 (>=50)
    expect(classifyMove(1, false, sacMv(), 67.6212, null, null)).toBe('Brilliant')
  })

  it('blocked: sacrifice played from a position that stays lost afterward', () => {
    // winPctBefore=24.89 (cp=-300), loss=1 → winPctAfter=23.89 (<50) — still losing
    expect(classifyMove(1, false, sacMv(), 24.8874, null, null)).not.toBe('Brilliant')
    expect(classifyMove(1, false, sacMv(), 24.8874, null, null)).toBe('Excellent')
  })

  it('blocked: the engine line wins the material straight back (sacrificeRegained, param 11)', () => {
    expect(classifyMove(1, false, sacMv(), 67.6212, null, null, undefined, undefined, undefined, false, true)).not.toBe('Brilliant')
    expect(classifyMove(1, false, sacMv(), 67.6212, null, null, undefined, undefined, undefined, false, true)).toBe('Excellent')
  })

  it('fires: a sac stays Brilliant in a winning position while the 2nd-best line is not yet clearly won', () => {
    // secondBestCp +300 (mover's view) is below the "winning anyway" bar of +700.
    expect(classifyMove(1, false, sacMv(), 92.9397, null, 300)).toBe('Brilliant')
  })

  it('blocked: the 2nd-best line already wins by 7+ pawns (no need to sacrifice)', () => {
    expect(classifyMove(1, false, sacMv(), 92.9397, null, 700)).not.toBe('Brilliant')
  })

  it('fires: a mate-scored 2nd-best line does not count as "winning anyway" (26.Rxf5)', () => {
    expect(classifyMove(1, false, sacMv(), 99.9, null, 10000)).toBe('Brilliant')
  })

  it('blocked: promotions are never Brilliant, even when the new queen is given up', () => {
    // b7-b8=Q walks into ...Rxb8.
    const promo = new Chess('7k/1P6/8/8/8/8/1r6/K7 w - - 0 1').move({ from: 'b7', to: 'b8', promotion: 'q' })
    expect(classifyMove(1, false, promo, 67.6212, null, null)).not.toBe('Brilliant')
  })

  it('blocked: loss too big (> 2)', () => {
    expect(classifyMove(3, false, sacMv(), 67.6212, null, null)).not.toBe('Brilliant')
  })

  it('blocked: move is not a sacrifice', () => {
    const notASac = mv('Nf3')
    expect(classifyMove(1, false, notASac, 67.6212, null, null)).not.toBe('Brilliant')
  })

  it('blocked: suppressBrilliant=true skips only the Brilliant branch (one per combination)', () => {
    expect(classifyMove(1, false, sacMv(), 67.6212, null, null, undefined, undefined, undefined, true)).toBe('Excellent')
  })

  it('capturing while a costlier piece was ALREADY hanging → not a sacrifice', () => {
    // Rxc6 wins a knight clean (no recapture on c6). The queen on d5 hangs to ...Bf7xd5
    // both before and after the move, but only the moved piece can be the sacrifice.
    const chess = new Chess('6k1/5b2/2n5/3Q4/8/8/8/2R3K1 w - - 0 1')
    const move = chess.move({ from: 'c1', to: 'c6' })
    expect(isSacrifice(move)).toBe(false)
    expect(classifyMove(1, false, move, 67.6212, null, null)).not.toBe('Brilliant')
  })

  it('blocked: a MORE valuable own piece hangs FRESHLY at the same time (hasCostlierHangingPiece veto)', () => {
    // Bd4-b6 offers the bishop to ...axb6 (a real sacrifice) but also unblocks the
    // d-file, leaving the queen on d1 to ...Rd8xd1 with no recapture. Giving up a
    // bishop while dropping the queen is a blunder, not a brilliancy.
    const chess = new Chess('3r4/p6k/8/8/3B4/8/8/3Q2K1 w - - 0 1')
    const move = chess.move({ from: 'd4', to: 'b6' })
    expect(isSacrifice(move)).toBe(true)
    expect(classifyMove(1, false, move, 67.6212, null, null)).not.toBe('Brilliant')
  })
})

describe('classifyMove — Great', () => {
  it('fires: best move keeps the game fine, 2nd-best loses it (critical position)', () => {
    // bestCp=200 → winPctBefore=67.62 (<85); secondBestCp=-400 → winPct=18.65 (<50); gap≈48.97
    expect(classifyMove(0, true, undefined, 67.6212, 200, -400)).toBe('Great')
  })

  it('blocked: big gap but 2nd-best is still favored to win (key regression)', () => {
    // bestCp=450 → winPctBefore=83.98 (<85); secondBestCp=20 → winPct=51.84 (NOT <50); gap≈32.14 (passes gap alone)
    expect(classifyMove(0, true, undefined, 83.9826, 450, 20)).not.toBe('Great')
  })

  it('blocked: ordinary recapture-style gap that would have wrongly fired under the old >=10 threshold', () => {
    // bestCp=300, secondBestCp=100 → gap≈16.01
    expect(classifyMove(0, true, undefined, 75.1126, 300, 100)).not.toBe('Great')
  })

  it('fires: 2nd-best alternative is forced mate', () => {
    // bestCp=50 → winPctBefore=54.59 (<85); secondBestCp=-10000 (mate sentinel) → winPct≈0; gap≈54.59
    expect(classifyMove(0, true, undefined, 54.5896, 50, -10000)).toBe('Great')
  })

  it('blocked: not the engine\'s best move', () => {
    expect(classifyMove(0, false, undefined, 67.6212, 200, -400)).not.toBe('Great')
  })

  it('blocked: position already comfortably winning (winPctBefore >= 85)', () => {
    // bestCp=900 → winPctBefore=96.49 (>=85)
    expect(classifyMove(0, true, undefined, 96.4902, 900, -400)).not.toBe('Great')
  })

  it('blocked: secondBestCp is null (no throw, no false positive)', () => {
    expect(classifyMove(0, true, undefined, 67.6212, 200, null)).not.toBe('Great')
  })

  // Refutation branch (opponentBlundered=param 12): best move right after the opponent
  // blundered, with a moderate gap — fires even when the 2nd-best line is NOT losing.
  it('refutation: fires on best-after-blunder with a moderate gap and a still-playable 2nd-best', () => {
    // winPct(481)=85.45, winPct(90)=58.21 → gap≈27.2; 2nd-best NOT losing (>50), winPctBefore<90.
    expect(classifyMove(0, true, undefined, 85.45, 481, 90, undefined, undefined, undefined, false, undefined, true, false)).toBe('Great')
  })

  it('refutation: same values WITHOUT an opponent blunder are not Great', () => {
    // winPctBefore 85.45 ≥ 85 and 2nd-best ≥ 50 → the "only good move" branch cannot fire either.
    expect(classifyMove(0, true, undefined, 85.45, 481, 90)).not.toBe('Great')
  })

  it('refutation: blocked when the move is a trivial recapture (isTrivialRecapture=param 13)', () => {
    expect(classifyMove(0, true, undefined, 85.45, 481, 90, undefined, undefined, undefined, false, undefined, true, true)).not.toBe('Great')
  })

  it('refutation: fires in an already-won position when it is the uniquely critical move (huge gap)', () => {
    // winPctBefore=95.83 (cp 851) ≥ 90, but 2nd-best drops to ≈38% → gap ≈ 57.8 ≥ only-move gap.
    // (22.Rxf7 pattern: the only move that keeps the forced win.)
    expect(classifyMove(0, true, undefined, 95.83, 851, -132, undefined, undefined, undefined, false, undefined, true, false)).toBe('Great')
  })

  it('refutation: blocked in an already-won position when the gap is only moderate', () => {
    // winPctBefore=95.83 ≥ 90 and gap ≈ 37.6 (< only-move gap) → routine best move, not Great.
    expect(classifyMove(0, true, undefined, 95.83, 851, 90, undefined, undefined, undefined, false, undefined, true, false)).not.toBe('Great')
  })

  it('trivial recapture vetoes the "only good move" Great branch too', () => {
    // Same values as the classic only-good-move Great test, but flagged as a recapture.
    expect(classifyMove(0, true, undefined, 67.6212, 200, -400)).toBe('Great')
    expect(classifyMove(0, true, undefined, 67.6212, 200, -400, undefined, undefined, undefined, false, undefined, false, true)).not.toBe('Great')
  })
})

describe('classifyMove — rating-aware Brilliant/Great thresholds', () => {
  it('lenient (<1600) loosens the Brilliant loss gate', () => {
    // loss=2.5 is between the neutral max (2) and the lenient max (3).
    expect(classifyMove(2.5, false, sacMv(), 67.6212, null, null, undefined, undefined)).not.toBe('Brilliant')
    expect(classifyMove(2.5, false, sacMv(), 67.6212, null, null, undefined, undefined, 1400)).toBe('Brilliant')
    // A rating inside the neutral band (1600-2000) behaves exactly like no rating at all.
    expect(classifyMove(2.5, false, sacMv(), 67.6212, null, null, undefined, undefined, 1800)).not.toBe('Brilliant')
  })

  it('strict (>2000) tightens the Brilliant loss gate', () => {
    // loss=1.5 is between the strict max (1) and the neutral max (2).
    expect(classifyMove(1.5, false, sacMv(), 67.6212, null, null, undefined, undefined)).toBe('Brilliant')
    expect(classifyMove(1.5, false, sacMv(), 67.6212, null, null, undefined, undefined, 2200)).not.toBe('Brilliant')
  })

  it('an exchange sacrifice counts at every rating tier (chess.com: 25...Rad8+ was Brilliant)', () => {
    expect(classifyMove(1, false, exchMv(), 67.6212, null, null, undefined, undefined)).toBe('Brilliant')
    expect(classifyMove(1, false, exchMv(), 67.6212, null, null, undefined, undefined, 1400)).toBe('Brilliant')
    expect(classifyMove(1, false, exchMv(), 67.6212, null, null, undefined, undefined, 2200)).toBe('Brilliant')
  })

  it('lenient (<1600) loosens the Great "only good move" gap requirement', () => {
    // bestCp=300 (winPct≈75.11), secondBestCp=-20 (winPct≈48.16) → gap≈26.95:
    // below the neutral min (30), but above the lenient min (25).
    expect(classifyMove(0, true, undefined, 75.1126, 300, -20)).not.toBe('Great')
    expect(classifyMove(0, true, undefined, 75.1126, 300, -20, undefined, undefined, 1400)).toBe('Great')
  })

  it('lenient (<1600) loosens the Great swing branches\' near-best tolerance', () => {
    // loss=2.0 is between the neutral max (1.5) and the lenient max (2.5).
    expect(classifyMove(2.0, false, undefined, 40, null, null, undefined, 52)).not.toBe('Great')
    expect(classifyMove(2.0, false, undefined, 40, null, null, undefined, 52, 1400)).toBe('Great')
  })

  it('strict (>2000) tightens the Great swing branches\' near-best tolerance', () => {
    // loss=1.2 is between the strict max (1.0) and the neutral max (1.5).
    expect(classifyMove(1.2, false, undefined, 40, null, null, undefined, 52)).toBe('Great')
    expect(classifyMove(1.2, false, undefined, 40, null, null, undefined, 52, 2200)).not.toBe('Great')
  })

  it('tier boundaries are inclusive of neutral: exactly 1600 and exactly 2000 behave as no rating', () => {
    // 1600 must NOT get lenient treatment (loss=2.5 stays blocked, same as the lenient test above).
    expect(classifyMove(2.5, false, sacMv(), 67.6212, null, null, undefined, undefined, 1600)).not.toBe('Brilliant')
    // 2000 must NOT get strict treatment (loss=1.5 stays Brilliant, same as the strict test above).
    expect(classifyMove(1.5, false, sacMv(), 67.6212, null, null, undefined, undefined, 2000)).toBe('Brilliant')
  })
})

describe('classifyMove — Great by the gap to the second-best line, below 1600', () => {
  // cp → win%: 600 → 90, 200 → 68, 150 → 63, 110 → 60, 30 → 53, 0 → 50, -200 → 32, -500 → 14.
  const bestMove = (bestCp: number, secondCp: number, { loss = 0, erred = false, rating = 800 as number | null } = {}) =>
    classifyMove(
      loss, true, undefined, winPct(bestCp), bestCp, secondCp, undefined, winPct(bestCp) - loss, rating ?? undefined,
      false, false, erred,
    )

  it('fires: keeps an advantage the second-best line mostly gives away', () => {
    expect(bestMove(200, 30)).toBe('Great')
  })

  it('blocked: the gap is too small, or the position is level or won anyway', () => {
    expect(bestMove(200, 110)).toBe('Best')
    expect(bestMove(0, -500)).toBe('Best')
    expect(bestMove(600, 150)).toBe('Best')
  })

  it('right after an opponent error a small gap is enough, but not a tiny one', () => {
    expect(bestMove(200, 110, { erred: true })).toBe('Great')
    expect(bestMove(200, 160, { erred: true })).toBe('Best')
  })

  it('a level position is enough right after an opponent error, a lost one is not', () => {
    expect(bestMove(0, -200, { erred: true })).toBe('Great')
    expect(bestMove(-200, -500, { erred: true })).toBe('Best')
  })

  it('blocked: the move itself loses more than search noise', () => {
    expect(bestMove(200, 30, { loss: 2 })).toBe('Great')
    expect(bestMove(200, 30, { loss: 3 })).toBe('Best')
  })

  it('higher or unknown ratings keep the stricter only-move rule', () => {
    for (const rating of [1800, 2200, null]) {
      expect(bestMove(200, 30, { rating }), String(rating)).toBe('Best')
      expect(bestMove(0, -500, { rating }), String(rating)).toBe('Great')
    }
  })
})

describe('classifyMove — Great swing branches', () => {
  it('fires: lost -> equal via a near-best move (winPctAfterRaw, not the loss-derived reconstruction)', () => {
    // winPctBefore=40 (lost), loss=1 (near-best, isNearBest), winPctAfterRaw=52 (equal) —
    // only reachable via the explicit winPctAfterRaw param, since winPctBefore - loss = 39
    // could never reach 52 (that's exactly the bug this param fixes).
    expect(classifyMove(1, false, undefined, 40, null, null, undefined, 52)).toBe('Great')
  })

  it('fires: equal -> winning via a near-best move', () => {
    expect(classifyMove(1, false, undefined, 52, null, null, undefined, 78)).toBe('Great')
  })

  it('blocked: a jump within the search noise around 0.0', () => {
    expect(classifyMove(0, false, undefined, 49.5, null, null, undefined, 50.1)).toBe('Excellent')
    expect(classifyMove(0, false, undefined, 46, null, null, undefined, 51)).toBe('Great')
  })

  it('blocked: near-best but no swing (still comfortably winning either way)', () => {
    // winPctBefore=70 doesn't qualify for either swing bracket (<50 or <=55)
    expect(classifyMove(1, false, undefined, 70, null, null, undefined, 71)).not.toBe('Great')
  })

  it('blocked: swing-shaped values but loss too big (not near-best)', () => {
    expect(classifyMove(5, false, undefined, 40, null, null, undefined, 52)).not.toBe('Great')
  })

  it('blocked: winPctAfterRaw omitted — swing branch does not fire (safe default)', () => {
    expect(classifyMove(1, false, undefined, 40, null, null)).not.toBe('Great')
  })
})

describe('ignoredThreatSquares', () => {
  // 190986597684: 14.Be3 attacks the undefended c5-bishop.
  const game = '1.e4 e5 2.d4 exd4 3.Qxd4 Nc6 4.Qa4 Bc5 5.Bb5 Nge7 6.Bxc6 Nxc6 7.Qc4 d6 8.Nf3 Be6 ' +
    '9.Qd3 Qf6 10.O-O O-O 11.Bg5 Qg6 12.Nc3 Ne5 13.Nxe5 dxe5 14.Be3'
  const reply = (san: string) => {
    const chess = new Chess()
    chess.loadPgn(game)
    chess.move(san)
    const moves = chess.history({ verbose: true }) as Move[]
    return { move: moves[moves.length - 1], prev: moves[moves.length - 2] }
  }

  it('finds the piece a quiet move leaves to a new threat', () => {
    const { move, prev } = reply('Bh3')
    expect(sacrificeSquares(move)).toEqual([])
    expect(ignoredThreatSquares(move, prev)).toEqual(['c5'])
  })

  it('is empty when the piece is defended, moved or traded', () => {
    for (const san of ['b6', 'Bd6', 'Bxe3']) {
      const { move, prev } = reply(san)
      expect(ignoredThreatSquares(move, prev), san).toEqual([])
    }
  })

  it('is empty when the threat is older than the last move', () => {
    // 15.Kh1 is no new threat: the bishop has been hanging since 14.Be3.
    const chess = new Chess()
    chess.loadPgn(`${game} Bh3 15.Kh1`)
    chess.move('Rfd8')
    const moves = chess.history({ verbose: true }) as Move[]
    expect(ignoredThreatSquares(moves[moves.length - 1], moves[moves.length - 2])).toEqual([])
  })

  it('is empty without a previous move', () => {
    expect(ignoredThreatSquares(reply('Bh3').move, undefined)).toEqual([])
  })
})

describe('classifyMove — Miss', () => {
  it('fires: opponent handed you a win (winPctPrior<80), you let it slip to equal/worse', () => {
    // winPctBefore=85, loss=35 → winPctAfter=50 (<=55); winPctPrior=60 (<80)
    expect(classifyMove(35, false, undefined, 85, null, null, 60)).toBe('Miss')
  })

  it('blocked: was already winning big before the opponent\'s move (winPctPrior>=80)', () => {
    // Same before/after as the firing case, but winPctPrior=90 → not a freshly created win
    expect(classifyMove(35, false, undefined, 85, null, null, 90)).not.toBe('Miss')
    expect(classifyMove(35, false, undefined, 85, null, null, 90)).toBe('Blunder')
  })

  it('blocked: result didn\'t drop far enough (winPctAfter above the ceiling)', () => {
    // winPctBefore=85, loss=15 → winPctAfter=70 (>55, not "let slip")
    expect(classifyMove(15, false, undefined, 85, null, null, 60)).not.toBe('Miss')
    expect(classifyMove(15, false, undefined, 85, null, null, 60)).toBe('Mistake')
  })

  it('winPctPrior omitted (undefined) still fires on the two core conditions', () => {
    expect(classifyMove(35, false, undefined, 85, null, null)).toBe('Miss')
  })

  // An error right after the opponent's: args are loss, winPctBefore, winPctPrior, winPctAfterRaw.
  const afterError = (loss: number, before: number, prior: number, after: number, opponentErred = true) =>
    classifyMove(loss, false, undefined, before, null, null, prior, after, undefined, false, false, opponentErred)

  it('fires: handing back the opponent\'s error from a level or better position', () => {
    expect(afterError(11, 71, 55, 60)).toBe('Miss')
    expect(afterError(25, 60, 30, 35)).toBe('Miss')
  })

  it('blocked: no error by the opponent before', () => {
    expect(afterError(11, 71, 55, 60, false)).toBe('Mistake')
  })

  it('blocked: only an Inaccuracy, still worse before the move, or winning all along', () => {
    expect(afterError(9, 71, 55, 62)).toBe('Inaccuracy')
    expect(afterError(25, 40, 10, 15)).toBe('Blunder')
    expect(afterError(15, 95, 90, 80)).toBe('Mistake')
  })

  it('blocked: the move allows a forced mate', () => {
    expect(afterError(50, 50, 4, 0)).toBe('Blunder')
  })
})

describe('buildMoveAnalyses — Vorzeichen-Logik', () => {
  it('white blunder: cp drops from 0 to -500 → Blunder', () => {
    const [a] = buildMoveAnalyses([mv('d4')], [ev(0), ev(-500)])
    expect(a.classification).toBe('Blunder')
    expect(a.lossInWinPct).toBeGreaterThan(20)
  })

  it('white improvement: cp rises 0→+200 → 0 loss (clamped)', () => {
    const [a] = buildMoveAnalyses([mv('Nxf7')], [ev(0), ev(200)])
    expect(a.lossInWinPct).toBe(0)
    expect(a.classification).toBe('Excellent')
  })

  it('black good move: cp drops in white-perspective (200→100) → 0 loss', () => {
    // evalResults: [before-white, after-white/before-black, after-black]
    // Black plays at index 1; cp goes 200→100 (white advantage shrinks = black improved)
    // Correct: from black perspective cpBefore=-200, cpAfter=-100 → winPct improved → loss=0
    // Bug (no negation): 200→100 would give loss≈8.5 → Inaccuracy (WRONG)
    const moves = [mv('e4'), mv('Nc6')]
    const evals = [ev(0), ev(200), ev(100)]
    const analyses = buildMoveAnalyses(moves, evals)
    const blackMove = analyses.find(a => a.moveIndex === 1)!
    expect(blackMove.lossInWinPct).toBe(0)
    expect(blackMove.classification).toBe('Excellent')
  })

  it('black blunder: cp rises in white-perspective (0→+500) → Blunder', () => {
    // Black plays at index 1; after black's move white has +500 → black blundered
    const moves = [mv('e4'), mv('Nd4??')]
    const evals = [ev(0), ev(0), ev(500)]
    const analyses = buildMoveAnalyses(moves, evals)
    const blackMove = analyses.find(a => a.moveIndex === 1)!
    // From black: cpBefore=0 → winPct=50, cpAfter=-500 → winPct≈10 → loss≈40 → Blunder
    expect(blackMove.classification).toBe('Blunder')
    expect(blackMove.lossInWinPct).toBeGreaterThan(20)
  })

  it('loss is clamped to 0 — never negative', () => {
    // White gains material: eval goes from 0 to +400 → would give negative loss without clamp
    const [a] = buildMoveAnalyses([mv('Rxf7')], [ev(0), ev(400)])
    expect(a.lossInWinPct).toBe(0)
  })

  it('isEngineBestMove: san === bestMoveSan → Best', () => {
    const [a] = buildMoveAnalyses([mv('e4')], [ev(0, 'e4'), ev(50)])
    expect(a.classification).toBe('Best')
  })

  it('isEngineBestMove: san !== bestMoveSan → not Best', () => {
    // -400cp: loss = winPct(0)-winPct(-400) ≈ 50-18.6 = 31.4 → Blunder
    const [a] = buildMoveAnalyses([mv('d4')], [ev(0, 'e4'), ev(-400)])
    expect(a.classification).not.toBe('Best')
    expect(a.classification).toBe('Blunder')
  })

  it('skips positions where evalResults entry is null', () => {
    const analyses = buildMoveAnalyses([mv('e4')], [ev(0), null])
    expect(analyses).toHaveLength(0)
  })

  it('mate score treated as ±10000 cp', () => {
    // White announces mate: evalBefore has mate=2 (white mates in 2), evalAfter also mate=1
    const mateEv = (mateIn: number): EvalResult => ({ cp: null, mate: mateIn, bestMoveSan: null, pv: null, secondBestCp: null, secondBestMoveSan: null, thirdBestCp: null, thirdBestMoveSan: null })
    const [a] = buildMoveAnalyses([mv('Qh5+')], [mateEv(2), mateEv(1)])
    // Both map to +10000 from white's perspective → loss ≈ 0
    expect(a.lossInWinPct).toBe(0)
  })

  it('accuracy field is populated on each MoveAnalysis', () => {
    const [a] = buildMoveAnalyses([mv('e4')], [ev(0), ev(0)])
    expect(a.accuracy).toBeGreaterThanOrEqual(0)
    expect(a.accuracy).toBeLessThanOrEqual(100)
  })
})

describe('buildMoveAnalyses — Brilliant/Great end-to-end', () => {
  it('sacrifice played from a losing position is NOT Brilliant, even with tiny loss', () => {
    // cpBefore=-300 (winPct≈24.89), cpAfter=-320 (winPct≈23.54) → loss≈1.35, still losing after
    const [a] = buildMoveAnalyses([sacMv()], [ev(-300), ev(-320)])
    expect(a.classification).not.toBe('Brilliant')
    expect(a.classification).toBe('Excellent')
  })

  it('sacrifice played while staying afloat IS Brilliant', () => {
    // cpBefore=200 (winPct≈67.62), cpAfter=180 (winPct≈65.99) → loss≈1.63, still >=50 after
    const [a] = buildMoveAnalyses([sacMv()], [ev(200), ev(180)])
    expect(a.classification).toBe('Brilliant')
  })

  it('end-to-end: the opponent\'s best reply captures the sac → Brilliant', () => {
    // After Nc3-d5 the knight is en prise on d5; the engine\'s best reply exd5 grabs it.
    const [a] = buildMoveAnalyses([sacMv()], [ev(200), ev(180, 'exd5')])
    expect(a.classification).toBe('Brilliant')
  })

  it('end-to-end: a declined sac is still Brilliant (23.Nf6+ …Kf7 was, on chess.com)', () => {
    const [a] = buildMoveAnalyses([sacMv()], [ev(200), ev(180, 'Kd7')])
    expect(a.classification).toBe('Brilliant')
  })

  it('end-to-end: no Brilliant when a forced mate was on the board and the move lets it go', () => {
    // 27.Qxf7+ instead of 27.Qd8# keeps a huge edge (win% barely moves) but is a Miss on chess.com.
    const mate: EvalResult = { ...ev(0), cp: null, mate: 3 }
    const [a] = buildMoveAnalyses([sacMv()], [mate, ev(1200, 'exd5')])
    expect(a.classification).not.toBe('Brilliant')
  })

  it('a genuine sacrifice inside opening theory is still Brilliant (book override)', () => {
    // openingPly=1 → move 0 is "book", but a confirmed sac (exd5 grabs the knight) is promoted.
    const [a] = buildMoveAnalyses([sacMv()], [ev(200), ev(180, 'exd5')], 1)
    expect(a.classification).toBe('Brilliant')
  })

  it('a normal book move stays Book (override promotes only Brilliant/Great)', () => {
    const [a] = buildMoveAnalyses([mv('Nf3')], [ev(200), ev(180, 'Kd7')], 1)
    expect(a.classification).toBe('Book')
  })

  it('trivial recapture is not Great end-to-end even when the gap would trigger it', () => {
    // 1.Rxd8+ Kxd8 — Black recaptures on the same square. Evals would make Kxd8 an
    // only-good-move Great (gap≈49, 2nd-best losing), but the recapture veto downgrades it.
    const chess = new Chess('3rk3/8/8/8/8/8/8/3RK3 w - - 0 1')
    const rxd8 = chess.move('Rxd8+')
    const kxd8 = chess.move('Kxd8')
    const analyses = buildMoveAnalyses([rxd8, kxd8], [ev(0), ev(-200, 'Kxd8', 400), ev(-190)])
    expect(analyses.find(a => a.moveIndex === 1)!.classification).not.toBe('Great')
  })

  it('only one Brilliant per combination: the consecutive follow-up sac is suppressed', () => {
    // White sacrifices on plies 0 and 2 (same combination); Black's reply in between.
    // Evals keep both White sacs in the Brilliant window (loss≈1.6, winPct>=50 after);
    // only the first may fire, the follow-up falls through to Excellent.
    const moves = [sacMv(), mv('h6'), sacMv()]
    const evals = [ev(200), ev(180), ev(200), ev(180)]
    const analyses = buildMoveAnalyses(moves, evals)
    expect(analyses.find(a => a.moveIndex === 0)!.classification).toBe('Brilliant')
    expect(analyses.find(a => a.moveIndex === 2)!.classification).toBe('Excellent')
  })

  it('Great fires end-to-end via secondBestCp on the EvalResult', () => {
    // bestCp=200 (winPctBefore≈67.62<85), secondBestCp=-400 (winPct≈18.65<50) → gap≈48.97
    const [a] = buildMoveAnalyses([mv('Nf3')], [ev(200, 'Nf3', -400), ev(180)])
    expect(a.classification).toBe('Great')
  })

  it('rating-aware: whiteRating/blackRating are threaded through per-mover, not swapped', () => {
    // cpBefore=200 (winPct≈67.62), cpAfter=165 (winPct≈64.74) → loss≈2.88 for White's sac —
    // too big for neutral (max 2) but within the lenient band (max 3, whiteRating < 1600).
    const moves = [sacMv()]
    const evals = [ev(200), ev(165)]

    const [noRating] = buildMoveAnalyses(moves, evals)
    expect(noRating.classification).not.toBe('Brilliant')

    // blackRating=2200 (strict) must have no effect on White's move — only whiteRating matters here.
    const [whiteLenient] = buildMoveAnalyses(moves, evals, 0, 1400, 2200)
    expect(whiteLenient.classification).toBe('Brilliant')
  })
})

describe('buildMoveAnalyses — Miss end-to-end', () => {
  it('opponent blunder creates a fresh win that the mover then lets slip → Miss, not Blunder', () => {
    // m0 (white, arbitrary) → m1 (black blunders: white's cp jumps 100→470, winPct≈59→85,
    // i.e. a fresh win appears) → m2 (white fails to convert: cp drops back to 50, winPct≈55).
    // Without the winPctPrior guard this would just be a 30-point-loss Blunder.
    const moves = [mv('Nf3'), mv('Bad??'), mv('Meh')]
    const evals = [ev(0), ev(100), ev(470), ev(50)]
    const analyses = buildMoveAnalyses(moves, evals)
    const whiteMove = analyses.find(a => a.moveIndex === 2)!
    expect(whiteMove.classification).toBe('Miss')
  })
})

describe('moveAccuracy', () => {
  it('returns ~100 at loss=0 (perfect move)', () => {
    expect(moveAccuracy(0)).toBeCloseTo(100, 0)
  })

  it('is clamped to max 100', () => {
    expect(moveAccuracy(0)).toBeLessThanOrEqual(100)
  })

  it('returns ~62.6 at loss=5', () => {
    expect(moveAccuracy(5)).toBeCloseTo(62.6, 0)
  })

  it('returns ~38.8 at loss=10', () => {
    expect(moveAccuracy(10)).toBeCloseTo(38.8, 0)
  })

  it('returns ~13.9 at loss=20', () => {
    expect(moveAccuracy(20)).toBeCloseTo(13.9, 0)
  })

  it('is clamped to 0 for very large loss', () => {
    expect(moveAccuracy(100)).toBe(0)
  })

  it('is monotonically decreasing: loss=5 > loss=20', () => {
    expect(moveAccuracy(5)).toBeGreaterThan(moveAccuracy(20))
  })
})

describe('buildMoveAnalyses — Book classification', () => {
  it('marks moves below openingPly as Book', () => {
    const moves = [mv('e4'), mv('e5'), mv('Nf3')]
    const evals = [ev(0), ev(0), ev(0), ev(0)]
    const analyses = buildMoveAnalyses(moves, evals, 2)
    expect(analyses[0].classification).toBe('Book')
    expect(analyses[1].classification).toBe('Book')
    expect(analyses[2].classification).not.toBe('Book')
  })

  it('Book moves have lossInWinPct=0 and accuracy=100', () => {
    const analyses = buildMoveAnalyses([mv('e4'), mv('e5')], [ev(0), ev(0), ev(0)], 2)
    for (const a of analyses) {
      expect(a.lossInWinPct).toBe(0)
      expect(a.accuracy).toBe(100)
    }
  })

  it('openingPly=0 means no Book moves', () => {
    const analyses = buildMoveAnalyses([mv('e4')], [ev(0), ev(0)], 0)
    expect(analyses[0].classification).not.toBe('Book')
  })
})

describe('buildMoveAnalyses — Forced classification', () => {
  it('marks the only legal move in a position as Forced', () => {
    // king + rook vs. lone king, black to move — Ka7 is the only legal move
    const [onlyMove] = new Chess('k7/8/8/8/8/8/8/1R5K b - - 0 1').moves({ verbose: true })
    const analyses = buildMoveAnalyses([onlyMove], [ev(0), ev(0)])
    expect(analyses[0].classification).toBe('Forced')
    expect(analyses[0].accuracy).toBe(100)
    expect(analyses[0].lossInWinPct).toBe(0)
  })

  it('a normal move with multiple legal alternatives is not Forced', () => {
    const analyses = buildMoveAnalyses([mv('e4')], [ev(0), ev(0)])
    expect(analyses[0].classification).not.toBe('Forced')
  })
})

describe('buildMoveAnalyses — phase', () => {
  it('opening phase extends to at least ply 20 even when openingPly (book match) is shorter', () => {
    // openingPly=2 (book match ends early), but material stays high throughout — the opening
    // phase must still cover plies 0..19 (OPENING_MIN_PLIES), not just the 2 book plies.
    const moves = Array.from({ length: 25 }, () => mvAfter('Nf3', HIGH_MATERIAL_FEN))
    const evals = Array.from({ length: 26 }, () => ev(0))
    const analyses = buildMoveAnalyses(moves, evals, 2)
    expect(analyses[19].phase).toBe('opening')
    expect(analyses[20].phase).toBe('middlegame')
  })

  it('switches to endgame once non-pawn material drops at/below the threshold, and stays there', () => {
    const moves = [
      ...Array.from({ length: 20 }, () => mvAfter('Nf3', HIGH_MATERIAL_FEN)), // plies 0-19
      mvAfter('Qxd8', LOW_MATERIAL_FEN),  // ply 20: material collapses here
      mvAfter('Kxd8', LOW_MATERIAL_FEN),  // ply 21: stays endgame (sticky)
    ]
    const evals = Array.from({ length: 23 }, () => ev(0))
    const analyses = buildMoveAnalyses(moves, evals, 0)
    expect(analyses[19].phase).toBe('opening')  // still within OPENING_MIN_PLIES
    expect(analyses[20].phase).toBe('endgame')
    expect(analyses[21].phase).toBe('endgame')
  })

  it('Book and Forced moves still get a phase assigned', () => {
    const moves = [mv('e4'), mv('e5')]
    const evals = [ev(0), ev(0), ev(0)]
    const analyses = buildMoveAnalyses(moves, evals, 2)
    expect(analyses[0].classification).toBe('Book')
    expect(analyses[0].phase).toBe('opening')
    expect(analyses[1].phase).toBe('opening')
  })
})

describe('playerAccuracy', () => {
  it('returns null when analyses is empty', () => {
    expect(playerAccuracy([], 'white')).toBeNull()
    expect(playerAccuracy([], 'black')).toBeNull()
  })

  it('returns null when no moves for that player', () => {
    // Only one move at index 0 (white) — black has no moves
    const analyses = buildMoveAnalyses([mv('e4')], [ev(0), ev(0)])
    expect(playerAccuracy(analyses, 'black')).toBeNull()
  })

  it('returns white accuracy from even-index moves only', () => {
    const moves = [mv('e4'), mv('e5'), mv('Nf3')]
    const evals = [ev(0), ev(0), ev(0), ev(0)]
    const analyses = buildMoveAnalyses(moves, evals)
    const white = playerAccuracy(analyses, 'white')!
    expect(white).toBeGreaterThan(0)
    expect(white).toBeLessThanOrEqual(100)
    // White has 2 moves (index 0 and 2), both loss=0 → accuracy ≈ 100
    expect(white).toBeCloseTo(100, 0)
  })

  it('returns average accuracy for black (odd-index moves)', () => {
    const moves = [mv('e4'), mv('e5')]
    const evals = [ev(0), ev(0), ev(0)]
    const analyses = buildMoveAnalyses(moves, evals)
    const black = playerAccuracy(analyses, 'black')!
    expect(black).toBeGreaterThan(0)
    expect(black).toBeLessThanOrEqual(100)
  })

  it('lower accuracy when player blunders', () => {
    // White plays a blunder: cp drops from 0 to -500
    const analyses = buildMoveAnalyses([mv('d4')], [ev(0), ev(-500)])
    const white = playerAccuracy(analyses, 'white')!
    expect(white).toBeLessThan(50)
  })

  it('Book moves are excluded from accuracy calculation', () => {
    // 2 Book moves (white+black), then 1 non-Book move for white
    const moves = [mv('e4'), mv('e5'), mv('Nf3')]
    const evals = [ev(0), ev(0), ev(0), ev(0)]
    const analyses = buildMoveAnalyses(moves, evals, 2)
    // moves[0] (white, Book) excluded; moves[2] (white) included with loss=0 → ~100
    const white = playerAccuracy(analyses, 'white')!
    expect(white).toBeCloseTo(100, 0)
  })

  it('returns null when all player moves are Book', () => {
    // 2 moves both Book (openingPly=2); white has no non-Book moves
    const analyses = buildMoveAnalyses([mv('e4'), mv('e5')], [ev(0), ev(0), ev(0)], 2)
    expect(playerAccuracy(analyses, 'white')).toBeNull()
    expect(playerAccuracy(analyses, 'black')).toBeNull()
  })

  it('Forced moves are excluded from accuracy calculation', () => {
    // White: one Forced move (accuracy 100, would skew toward 100) + one Blunder (accuracy 10).
    // If Forced were included, the mean would be ~55; excluded, it must equal the Blunder alone.
    const analyses: MoveAnalysis[] = [
      { moveIndex: 0, lossInWinPct: 0, classification: 'Forced', accuracy: 100 },
      { moveIndex: 2, lossInWinPct: 30, classification: 'Blunder', accuracy: 10 },
    ]
    expect(playerAccuracy(analyses, 'white')).toBeCloseTo(10, 6)
  })

  it('scores a big blunder among strong moves between the harmonic and the arithmetic mean', () => {
    // Power mean (p = 0.37): the blunder costs more than its plain share of the arithmetic mean,
    // but doesn't collapse the game the way a harmonic mean does.
    const analyses: MoveAnalysis[] = [
      { moveIndex: 0, lossInWinPct: 0.1, classification: 'Excellent', accuracy: 99 },
      { moveIndex: 2, lossInWinPct: 0.1, classification: 'Excellent', accuracy: 99 },
      { moveIndex: 4, lossInWinPct: 30, classification: 'Blunder', accuracy: 20 },
      { moveIndex: 6, lossInWinPct: 0.1, classification: 'Excellent', accuracy: 99 },
    ]
    const arithmeticMean = (99 + 99 + 20 + 99) / 4 // 79.25
    const harmonicMean = 4 / (3 / 99 + 1 / 20) // 49.8
    const acc = playerAccuracy(analyses, 'white')!
    expect(acc).toBeLessThan(arithmeticMean)
    expect(acc).toBeGreaterThan(harmonicMean)
    expect(acc).toBeCloseTo(71.9, 0)
  })

  it('a near-zero move does not collapse the game score', () => {
    // 29 good moves and one 0-accuracy blunder: the old harmonic half dropped such a game
    // toward ~50; chess.com keeps it in the 70s-80s.
    const analyses: MoveAnalysis[] = Array.from({ length: 30 }, (_, i) => ({
      moveIndex: i * 2, lossInWinPct: i === 0 ? 60 : 1, classification: i === 0 ? 'Blunder' : 'Best',
      accuracy: i === 0 ? 0 : 90,
    }))
    expect(playerAccuracy(analyses, 'white')!).toBeGreaterThan(80)
  })
})

describe('phaseAccuracy', () => {
  it('returns null for every phase when analyses is empty', () => {
    expect(phaseAccuracy([], 'white')).toEqual({ opening: null, middlegame: null, endgame: null })
  })

  it('returns null for a phase with no qualifying moves (e.g. a game with no endgame)', () => {
    const analyses: MoveAnalysis[] = [
      { moveIndex: 0, lossInWinPct: 0, classification: 'Best', accuracy: 100, phase: 'opening' },
      { moveIndex: 2, lossInWinPct: 5, classification: 'Good', accuracy: 90, phase: 'middlegame' },
    ]
    const result = phaseAccuracy(analyses, 'white')
    expect(result.opening).not.toBeNull()
    expect(result.middlegame).not.toBeNull()
    expect(result.endgame).toBeNull()
  })

  it('splits accuracy per phase and ignores the other phases', () => {
    const analyses: MoveAnalysis[] = [
      { moveIndex: 0, lossInWinPct: 0,  classification: 'Best',    accuracy: 100, phase: 'opening' },
      { moveIndex: 2, lossInWinPct: 30, classification: 'Blunder', accuracy: 10,  phase: 'middlegame' },
      { moveIndex: 4, lossInWinPct: 0,  classification: 'Best',    accuracy: 100, phase: 'endgame' },
    ]
    const result = phaseAccuracy(analyses, 'white')
    expect(result.opening).toBeCloseTo(100, 0)
    expect(result.middlegame).toBeCloseTo(10, 0)
    expect(result.endgame).toBeCloseTo(100, 0)
  })

  it('excludes Book/Forced moves within a phase, same as playerAccuracy', () => {
    const analyses: MoveAnalysis[] = [
      { moveIndex: 0, lossInWinPct: 0, classification: 'Book',    accuracy: 100, phase: 'opening' },
      { moveIndex: 2, lossInWinPct: 0, classification: 'Forced',  accuracy: 100, phase: 'opening' },
      { moveIndex: 4, lossInWinPct: 30, classification: 'Blunder', accuracy: 10, phase: 'opening' },
    ]
    // If Book/Forced counted, the mean would sit near (100+100+10)/3 ≈ 70; excluded, it must
    // equal the Blunder's own accuracy.
    expect(phaseAccuracy(analyses, 'white').opening).toBeCloseTo(10, 6)
  })

  it('agrees with playerAccuracy when every move shares the same phase (consistency check)', () => {
    const analyses: MoveAnalysis[] = [
      { moveIndex: 0, lossInWinPct: 0.1, classification: 'Excellent', accuracy: 99, winPctAfterRaw: 70, phase: 'middlegame' },
      { moveIndex: 2, lossInWinPct: 0.1, classification: 'Excellent', accuracy: 99, winPctAfterRaw: 70, phase: 'middlegame' },
      { moveIndex: 4, lossInWinPct: 30,  classification: 'Blunder',   accuracy: 20, winPctAfterRaw: 70, phase: 'middlegame' },
      { moveIndex: 6, lossInWinPct: 0.1, classification: 'Excellent', accuracy: 99, winPctAfterRaw: 70, phase: 'middlegame' },
    ]
    const overall = playerAccuracy(analyses, 'white')!
    const middlegame = phaseAccuracy(analyses, 'white').middlegame!
    expect(middlegame).toBeCloseTo(overall, 5)
  })
})

describe('findKeyMoments', () => {
  function makeAnalyses(losses: number[]): MoveAnalysis[] {
    return losses.map((loss, i) => ({
      moveIndex: i,
      lossInWinPct: loss,
      classification: classifyMove(loss, false),
      accuracy: 100 - loss,
    }))
  }

  it('returns top-N move indices by lossInWinPct', () => {
    const analyses = makeAnalyses([5, 25, 3, 30, 10])
    const km = findKeyMoments(analyses, 3)
    expect(km.has(3)).toBe(true)  // loss=30 — highest
    expect(km.has(1)).toBe(true)  // loss=25 — second
    expect(km.has(4)).toBe(true)  // loss=10 — third
    expect(km.has(0)).toBe(false)
    expect(km.has(2)).toBe(false)
  })

  it('returns all when n >= analyses.length', () => {
    const analyses = makeAnalyses([5, 25, 3])
    const km = findKeyMoments(analyses, 10)
    expect(km.size).toBe(3)
  })

  it('excludes Book moves', () => {
    const analyses: MoveAnalysis[] = [
      { moveIndex: 0, lossInWinPct: 0, classification: 'Book', accuracy: 100 },
      { moveIndex: 1, lossInWinPct: 0, classification: 'Book', accuracy: 100 },
      { moveIndex: 2, lossInWinPct: 30, classification: 'Blunder', accuracy: 0 },
    ]
    const km = findKeyMoments(analyses, 3)
    expect(km.has(0)).toBe(false)
    expect(km.has(1)).toBe(false)
    expect(km.has(2)).toBe(true)
  })

  it('returns empty set for empty input', () => {
    expect(findKeyMoments([], 5).size).toBe(0)
  })
})
