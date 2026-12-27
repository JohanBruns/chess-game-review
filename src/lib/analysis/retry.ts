import { Chess } from 'chess.js'

export interface AttemptResult {
  san: string
  fenAfter: string
}

// Attempts a user-dragged move on the given position, auto-queening on promotion (no
// promotion-choice UI in this app). Returns null if the move is illegal — the board should
// snap the piece back in that case.
export function attemptMove(fen: string, from: string, to: string): AttemptResult | null {
  try {
    const chess = new Chess(fen)
    const move = chess.move({ from, to, promotion: 'q' })
    if (!move) return null
    return { san: move.san, fenAfter: chess.fen() }
  } catch {
    return null
  }
}

// Same equality check classify.ts uses for the 'Best' classification (isEngineBestMove) —
// exact SAN match, no near-best tolerance — except that any checkmate is right: no move is faster,
// and the engine names only one of several. bestMoveSan === null means "no engine reference
// available for this position" (tri-state), not "wrong".
export function isBestMove(attemptedSan: string, bestMoveSan: string | null): boolean | null {
  if (attemptedSan.endsWith('#')) return true
  return bestMoveSan === null ? null : attemptedSan === bestMoveSan
}
