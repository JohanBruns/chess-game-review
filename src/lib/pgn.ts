import { Chess } from 'chess.js'
import { looksLikePgn } from './chesscom'

// What a PGN may hold besides tags and moves: {comments}, ; comments to the end of the line and
// escaped lines starting with %. The tag alternative comes first so their characters inside a
// [Tag "value"] are left alone.
const TAG_OR_COMMENT_RE = /(\[\s*\w+\s*"(?:\\.|[^"\\\r\n])*"\s*\])|\{[^}]*\}|;[^\r\n]*|^%[^\r\n]*/gm
// chess.js ends a tag value at the first quote, even an escaped \" one. Stands in for it (a
// private-use character) while chess.js parses.
const QUOTE_STAND_IN = '\uE000'

// Loads a pasted PGN into chess.js, leniently. chess.com PGNs carry [%clk ...] / [%eval ...]
// annotations inside brace comments, which chess.js 1.x cannot parse, so comments go first.
// Line breaks have to stay until then: they are what ends a ; comment.
export function readPgn(pgn: string): Chess {
  const chess = new Chess()
  chess.loadPgn(withoutComments(pgn))
  for (const [name, value] of Object.entries(chess.getHeaders())) {
    if (value.includes(QUOTE_STAND_IN)) chess.setHeader(name, value.replaceAll(QUOTE_STAND_IN, '"'))
  }
  return chess
}

// The name in a White/Black tag, if there is one: chess.js fills a missing tag with "?".
export function playerName(tag: string | null | undefined): string | undefined {
  return tag && tag !== '?' ? tag : undefined
}

function withoutComments(pgn: string): string {
  return pgn
    .trim()
    .replace(TAG_OR_COMMENT_RE, (_match, tag?: string) =>
      tag?.replace(/\\(["\\])/g, (_escape, char: string) => (char === '"' ? QUOTE_STAND_IN : char)) ?? ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// Whether another game starts after the first one: tags after moves, or moves after a result.
function hasSeveralGames(pgn: string): boolean {
  const body = withoutComments(pgn).replace(/\[\s*\w+\s*"[^"]*"\s*\]/g, '[]')
  return /(?:\d\s*\.|1-0|0-1|1\/2-1\/2|\*)[^[\]]*\[\]/.test(body) ||
    /(?:1-0|0-1|1\/2-1\/2|\*)\s+\d+\s*\./.test(body)
}

const FEN_RE = /^([pnbrqk1-8]+\/){7}[pnbrqk1-8]+(\s|$)/i

// What to tell the user about an input readPgn threw on: chess.js's own messages list the tokens
// its grammar expected. People paste all sorts of things here, so name what it looks like.
export function describeLoadError(input: string, error: unknown): string {
  const text = input.trim()
  if (looksLikePgn(text)) {
    if (hasSeveralGames(text)) return 'This PGN contains several games. Only one game can be loaded at a time.'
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
