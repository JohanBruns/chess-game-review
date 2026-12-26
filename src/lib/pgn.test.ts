import { describe, it, expect } from 'vitest'
import { describeLoadError, readPgn } from './pgn'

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

  it('names an impossible move, and calls a garbled PGN unreadable', () => {
    expect(messageFor('1. e4 e5 2. Ke3 Nf6')).toBe('This PGN contains a move that is not possible: Ke3')
    expect(messageFor('Das ist keine Partie.\n1. e4 e5 2. Ke3 Qxz9')).toContain('This PGN could not be read')
    expect(messageFor('[White "Anna"]\n\n1. e4 {never closed')).toContain('This PGN could not be read')
  })
})
