import { Chess } from 'chess.js'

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
