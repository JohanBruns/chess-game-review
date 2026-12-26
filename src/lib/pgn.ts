import { Chess } from 'chess.js'
import { looksLikePgn } from './chesscom'

// What a PGN may hold besides tags and moves: {comments} and ; comments to the end of the line.
// The tag alternative comes first so their characters inside a [Tag "value"] are left alone.
const TAG_OR_COMMENT_RE = /(\[\s*\w+\s*"[^"\r\n]*"\s*\])|\{[^}]*\}|;[^\r\n]*/g

// Loads a pasted PGN into chess.js, leniently. chess.com PGNs carry [%clk ...] / [%eval ...]
// annotations inside brace comments, which chess.js 1.x cannot parse, so comments go first.
// Line breaks have to stay until then: they are what ends a ; comment.
export function readPgn(pgn: string): Chess {
  const chess = new Chess()
  const cleaned = pgn
    .trim()
    .replace(TAG_OR_COMMENT_RE, (_match, tag?: string) => tag ?? ' ')
    .replace(/\s+/g, ' ')
    .trim()
  chess.loadPgn(cleaned)
  return chess
}

const FEN_RE = /^([pnbrqk1-8]+\/){7}[pnbrqk1-8]+(\s|$)/i

// What to tell the user about an input readPgn threw on: chess.js's own messages list the tokens
// its grammar expected. People paste all sorts of things here, so name what it looks like.
export function describeLoadError(input: string, error: unknown): string {
  const text = input.trim()
  if (looksLikePgn(text)) {
    const move = String(error).match(/Invalid move in PGN: (\S+)/)?.[1]
    return move
      ? `This PGN contains a move that is not possible: ${move}`
      : 'This PGN could not be read. Check that it was copied completely.'
  }
  if (/https?:\/\/|www\.|chess\.com\//i.test(text)) {
    return 'This link does not lead to a chess.com game. For games from other sites, paste the PGN.'
  }
  if (FEN_RE.test(text)) return 'This is a single position (FEN). Paste the PGN of the whole game.'
  return 'This is not a PGN or a chess.com game link.'
}
