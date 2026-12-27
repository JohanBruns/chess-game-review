import { describe, it, expect } from 'vitest'
import { buildPgnFromCallbackGame } from './chesscom'
import { describeLoadError, playerName, readPgn } from './pgn'

describe('readPgn', () => {
  it('reads on after a ; comment, which ends with its line', () => {
    expect(readPgn('1. e4 e5 ; a comment up to the end of the line\n2. Nf3 Nc6 3. Bb5 a6 *').history())
      .toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6'])
    expect(readPgn('1. e4 e5 ; with a { in it\r\n2. Nf3 {and ; in here} Nc6 *').history())
      .toEqual(['e4', 'e5', 'Nf3', 'Nc6'])
  })

  it('keeps ; and { inside a tag value', () => {
    const chess = readPgn('[Event "Club; round {2}"]\n[White "Anna"]\n\n1. e4 {[%clk 0:03:00]} e5 *')
    expect(chess.getHeaders()).toMatchObject({ Event: 'Club; round {2}', White: 'Anna' })
    expect(chess.history()).toEqual(['e4', 'e5'])
  })

  it('reads escaped quotes and backslashes in a tag value', () => {
    const chess = readPgn('[White "Max \\"Ace\\" Muster"]\n[Site "C:\\\\chess"]\n[Black "Eva"]\n\n1. e4 e5 *')
    expect(chess.getHeaders()).toMatchObject({ White: 'Max "Ace" Muster', Site: 'C:\\chess', Black: 'Eva' })
    expect(chess.history()).toEqual(['e4', 'e5'])
    // Not escaped, just a value that ends in a backslash.
    expect(readPgn('[Site "C:\\"]\n[White "Anna"]\n\n1. e4 *').getHeaders()).toMatchObject({ Site: 'C:\\', White: 'Anna' })
  })

  it('loads the PGN buildPgnFromCallbackGame writes for a header with a quote', () => {
    const pgn = buildPgnFromCallbackGame({ moveList: 'mC0K', pgnHeaders: { Event: 'The "Open" \\ 2026' } })!
    expect(readPgn(pgn).getHeaders()).toMatchObject({ Event: 'The "Open" \\ 2026' })
  })

  it('skips lines that start with %', () => {
    const chess = readPgn('% exported by a tool\n[White "Anna"]\n\n1. e4 e5\n% 1. d4 d5\n2. Nf3 *')
    expect(chess.getHeaders()).toMatchObject({ White: 'Anna' })
    expect(chess.history()).toEqual(['e4', 'e5', 'Nf3'])
  })
})

describe('playerName', () => {
  it('knows no name when the PGN has none, an empty one or "?"', () => {
    const name = (tags: string) => playerName(readPgn(`${tags}\n\n1. e4 e5 *`).getHeaders().White)
    expect(name('')).toBeUndefined()
    expect(name('[White ""]')).toBeUndefined()
    expect(name('[White "?"]')).toBeUndefined()
    expect(name('[White "Paul Morphy"]')).toBe('Paul Morphy')
  })
})

describe('describeLoadError', () => {
  function messageFor(input: string): string {
    try {
      readPgn(input)
    } catch (e) {
      return describeLoadError(input, e)
    }
    throw new Error(`loaded: ${input}`)
  }

  it('says what is wrong with the input instead of quoting the parser', () => {
    expect(messageFor('hello')).toBe('This is not a PGN or a chess.com game link.')
    expect(messageFor('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1')).toContain('single position (FEN)')
    for (const link of ['https://lichess.org/abcdefgh', 'https://www.chess.com/game/live/abc', 'chess.com/play']) {
      expect(messageFor(link)).toContain('does not lead to a chess.com game')
    }
  })

  it('says so when there is more than one game', () => {
    const several = 'This PGN contains several games. Only one game can be loaded at a time.'
    expect(messageFor('[White "Anna"]\n\n1. e4 e5 1-0\n\n[White "Clara"]\n\n1. d4 d5 0-1\n')).toBe(several)
    expect(messageFor('[White "Anna"]\n\n1. e4 e5\n\n[White "Clara"]\n\n1. d4 d5')).toBe(several)
    expect(messageFor('1. e4 e5 1/2-1/2\n1. d4 d5 *')).toBe(several)
    // One broken game, with a move number and a result in its tags.
    expect(messageFor('[Event "Round 1. * 2. x"]\n[Result "1-0"]\n[White "Anna"]\n\n1. e4 e5 2. Ke3 1-0'))
      .toContain('not possible: Ke3')
  })

  it('names an impossible move, and calls a garbled PGN unreadable', () => {
    expect(messageFor('1. e4 e5 2. Ke3 Nf6')).toBe('This PGN contains a move that is not possible: Ke3')
    expect(messageFor('Das ist keine Partie.\n1. e4 e5 2. Ke3 Qxz9')).toContain('This PGN could not be read')
    expect(messageFor('[White "Anna"]\n\n1. e4 {never closed')).toContain('This PGN could not be read')
  })
})
