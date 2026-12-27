// Whether a move is White's. A game loaded from a [FEN] position can start with Black, so the
// move's own color decides; without one, White is taken to have moved first.
export function isWhiteMove(moveIndex: number, color?: 'w' | 'b'): boolean {
  return color ? color === 'w' : moveIndex % 2 === 0
}
