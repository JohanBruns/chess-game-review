import { describe, it, expect } from 'vitest'
import { Chess, type Move } from 'chess.js'
import { detectThemes } from './tactics'
import { buildBestPreview } from './review'
import type { EvalResult } from '../engine/useEngine'

function playMove(fen: string, san: string): Move {
  return new Chess(fen).move(san) as Move
}

function evalOf(partial: Partial<EvalResult>): EvalResult {
  return {
    cp: null, mate: null, bestMoveSan: null, pv: null,
    secondBestCp: null, secondBestMoveSan: null, thirdBestCp: null, thirdBestMoveSan: null,
    ...partial,
  }
}

const QUIET = evalOf({ cp: 0 })

describe('detectThemes', () => {
  it('flags a hanging piece the move leaves en prise', () => {
    // White queen steps onto the e-file where the black rook wins it for free.
    const move = playMove('4k3/4r3/8/8/8/8/4Q3/4K3 w - - 0 1', 'Qe5')
    const themes = detectThemes(move, QUIET, QUIET, null)
    const hanging = themes.find(t => t.kind === 'hangingPiece')
    expect(hanging).toBeDefined()
    expect(hanging!.description).toContain('queen on e5')
    expect(hanging!.highlight.squares).toContain('e5')
  })

  it('does not call the capturing piece hanging after an even trade', () => {
    // 4.Bxc6 in the Ruy Lopez Exchange: the bishop can be recaptured, but it just took a
    // knight of equal value — a trade, not a hanging piece.
    const fen = 'r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4'
    const themes = detectThemes(playMove(fen, 'Bxc6'), QUIET, QUIET, null)
    expect(themes.find(t => t.kind === 'hangingPiece')).toBeUndefined()
  })

  it('still flags a capture that loses material on the exchange', () => {
    // Qxe5+ grabs a pawn, but the d6-pawn recaptures: the queen (9) goes for a pawn (1) —
    // net 8, clearly hanging despite the capture compensation.
    const fen = '4k3/8/3p4/4p3/8/8/4Q3/4K3 w - - 0 1'
    const themes = detectThemes(playMove(fen, 'Qxe5+'), QUIET, QUIET, null)
    const hanging = themes.find(t => t.kind === 'hangingPiece')
    expect(hanging).toBeDefined()
    expect(hanging!.description).toContain('queen on e5')
  })

  it('detects a knight fork of king and rook', () => {
    const move = playMove('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'Nc7+')
    const themes = detectThemes(move, QUIET, QUIET, null)
    const fork = themes.find(t => t.kind === 'fork')
    expect(fork).toBeDefined()
    expect(fork!.description).toContain('king')
    expect(fork!.description).toContain('rook')
    expect(fork!.highlight.arrows).toHaveLength(2)
  })

  it('counts only undefended pieces as targets of a king', () => {
    // Both black pawns are defended (b4 by c5, c5 by the bishop): nothing for the king to take.
    const defended = detectThemes(playMove('4kb2/8/8/2p5/1p6/2K5/8/8 w - - 0 1', 'Kc4'), QUIET, QUIET, null)
    expect(defended).toEqual([])
    // The knight on f5 is defended by g4, only the pawn on h7 hangs.
    const oneFree = detectThemes(playMove('8/7P/5k2/5N2/6P1/8/8/K7 b - - 0 1', 'Kg6'), QUIET, QUIET, null)
    expect(oneFree.map(t => t.description)).toEqual(['it attacks the pawn on h7'])
  })

  it('names two forked pieces of the same kind once', () => {
    const rooks = detectThemes(playMove('r3r1k1/8/8/1N6/8/8/8/1K6 w - - 0 1', 'Nc7'), QUIET, QUIET, null)
    expect(rooks.map(t => t.description)).toEqual(['it forks two rooks'])
  })

  it('detects an attack on a single higher-value piece', () => {
    const move = playMove('7r/8/8/8/5N2/8/8/4K1k1 w - - 0 1', 'Ng6')
    const themes = detectThemes(move, QUIET, QUIET, null)
    const attack = themes.find(t => t.kind === 'attacksHigherValue')
    expect(attack).toBeDefined()
    expect(attack!.description).toContain('rook on h8')
  })

  it('flags a move that sets up a forced mate for the mover', () => {
    const move = playMove('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'e4')
    const themes = detectThemes(move, QUIET, evalOf({ mate: 2 }), null)
    const mate = themes.find(t => t.kind === 'mateThreat')
    expect(mate).toBeDefined()
    expect(mate!.highlight.arrows).toEqual([{ from: 'e2', to: 'e4' }])
  })

  it('says so when the move is checkmate, and nothing else', () => {
    // The engine gives the mated position no mate distance. The new queen also attacks the knight.
    const move = playMove('1n5k/4P1pp/8/8/8/8/8/4K3 w - - 0 1', 'e8=Q#')
    const themes = detectThemes(move, evalOf({ mate: 1 }), evalOf({ cp: 10000 }), null)
    expect(themes.map(t => t.description)).toEqual(['it is checkmate'])
    expect(themes[0].highlight.arrows).toEqual([{ from: 'e7', to: 'e8' }])
  })

  it('judges the targets of a promoted pawn by its new piece', () => {
    // King and knight are attacked, but a knight is no target for a queen.
    const move = playMove('1n5k/6P1/8/8/8/8/8/4K3 w - - 0 1', 'g8=Q+')
    expect(detectThemes(move, QUIET, QUIET, null).map(t => t.kind)).not.toContain('fork')
  })

  it('flags a move that allows a forced mate against the mover', () => {
    const move = playMove('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'e4')
    const themes = detectThemes(move, QUIET, evalOf({ mate: -1 }), null)
    const allows = themes.find(t => t.kind === 'allowsMate')
    expect(allows).toBeDefined()
    expect(allows!.highlight.squares).toContain('e1') // white king
  })

  it('does not blame a move for a forced mate that was already there', () => {
    const move = playMove('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'e4')
    const themes = detectThemes(move, evalOf({ mate: -4 }), evalOf({ mate: -3 }), null)
    expect(themes.find(t => t.kind === 'allowsMate')).toBeUndefined()
  })

  it('flags a missed forced mate, naming the mating move', () => {
    const fenBefore = '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1'
    const move = playMove(fenBefore, 'Ra2')
    const bestPreview = buildBestPreview(fenBefore, 'Ra8')
    const themes = detectThemes(move, evalOf({ mate: 1 }), evalOf({ cp: 500 }), bestPreview)
    const missed = themes.find(t => t.kind === 'missedMate')
    expect(missed).toBeDefined()
    expect(missed!.description).toContain('Ra8')
    expect(missed!.description).toContain('checkmate')
  })

  it('calls a missed mate in several moves a forced mate, not checkmate', () => {
    const fenBefore = '7k/8/8/8/8/8/R7/1R2K3 w - - 0 1'
    const move = playMove(fenBefore, 'Kd1')
    const themes = detectThemes(move, evalOf({ mate: 2 }), evalOf({ cp: 900 }), buildBestPreview(fenBefore, 'Ra7'))
    expect(themes.find(t => t.kind === 'missedMate')!.description).toBe('Ra7 would have forced mate in 2')
  })

  it('flags a missed win when a clearly winning position slips to equal', () => {
    // No mate; mover was winning (+5) before, equal (0) after.
    const fenBefore = '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1'
    const move = playMove(fenBefore, 'Ra2')
    const bestPreview = buildBestPreview(fenBefore, 'Ra8')
    const themes = detectThemes(move, evalOf({ cp: 500 }), evalOf({ cp: 0 }), bestPreview)
    const missed = themes.find(t => t.kind === 'missedWin')
    expect(missed).toBeDefined()
    expect(missed!.description).toContain('much stronger')
  })

  it('returns at most two themes, mate-tier first', () => {
    // A blunder that both allows mate and leaves the queen hanging → allowsMate ranks first.
    const move = playMove('4k3/4r3/8/8/8/8/4Q3/4K3 w - - 0 1', 'Qe5')
    const themes = detectThemes(move, QUIET, evalOf({ mate: -2 }), null)
    expect(themes.length).toBeLessThanOrEqual(2)
    expect(themes[0].kind).toBe('allowsMate')
  })

  it('finds no themes for a calm developing move', () => {
    const move = playMove('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'Nf3')
    expect(detectThemes(move, QUIET, QUIET, null)).toHaveLength(0)
  })
})
