import { describe, it, expect } from 'vitest'
import { readPgn } from './pgn'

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
