import { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { Chess } from 'chess.js'

export interface PlayoutView {
  active: boolean
  fen: string | null
  // The side the human controls — fixed to whoever was to move when practice started.
  userColor: 'w' | 'b'
  isUserTurn: boolean
  engineThinking: boolean
  gameOver: boolean
  // One-line outcome once the game ends (checkmate/draw), null while playing.
  resultText: string | null
  // The final position's eval (White's view, ±10000 = mate), null while playing.
  finalCp: number | null
  lastMove: { from: string; to: string } | null
  // Half-moves played since practice started (both sides), for the "move N" status line.
  moveCount: number
  start: (fen: string) => void
  exit: () => void
  applyUserMove: (from: string, to: string) => boolean
}

// The moves are kept, not just the current FEN: a FEN has no history, so a repeated position
// could never be recognised from it.
interface PlayoutGame {
  startFen: string
  moves: string[]
}

function replay(game: PlayoutGame): Chess {
  const chess = new Chess(game.startFen)
  for (const san of game.moves) chess.move(san)
  return chess
}

function outcome(chess: Chess, userColor: 'w' | 'b'): string | null {
  if (chess.isCheckmate()) {
    // Side to move is checkmated → the other side delivered mate.
    return chess.turn() === userColor ? 'Checkmate — the engine wins.' : 'Checkmate — you win!'
  }
  if (chess.isStalemate()) return 'Stalemate — draw.'
  if (chess.isInsufficientMaterial()) return 'Draw — insufficient material.'
  if (chess.isThreefoldRepetition()) return 'Draw — threefold repetition.'
  if (chess.isDraw()) return 'Draw.'
  return null
}

// "Practice from here" (Phase 8): the user takes over the current position and plays it out
// against a shallow, fast Stockfish (`requestPlayMove`, go movetime). The engine replies to every
// user move via the effect below. Nothing here touches useGame's state, so exiting simply drops
// this hook's state and the review board reappears at whatever ply it was on.
export function usePlayout(requestPlayMove: (fen: string, movetimeMs?: number) => Promise<string | null>) {
  const [game, setGame] = useState<PlayoutGame | null>(null)
  const [userColor, setUserColor] = useState<'w' | 'b'>('w')
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null)

  // Bumped on every start/exit so an in-flight engine reply from a previous session (or a session
  // the user just left) is discarded instead of landing on a stale/closed board.
  const genRef = useRef(0)
  const gameRef = useRef<PlayoutGame | null>(null)
  const userColorRef = useRef<'w' | 'b'>('w')
  useEffect(() => { gameRef.current = game }, [game])
  useEffect(() => { userColorRef.current = userColor }, [userColor])

  const active = game !== null
  const chess = useMemo(() => (game ? replay(game) : null), [game])
  const fen = chess?.fen() ?? null
  const moveCount = game?.moves.length ?? 0
  const gameOver = chess?.isGameOver() ?? false
  const resultText = chess ? outcome(chess, userColor) : null
  const finalCp = !chess || !gameOver ? null : !chess.isCheckmate() ? 0 : chess.turn() === 'w' ? -10000 : 10000
  const isUserTurn = active && !gameOver && chess!.turn() === userColor
  // Derived, not stored: whenever it's the engine's turn and the game isn't over, the reply
  // effect below is (or is about to be) running. Deriving it avoids a synchronous setState.
  const engineThinking = active && !gameOver && !isUserTurn

  const start = useCallback((startFen: string) => {
    genRef.current++
    let turn: 'w' | 'b' = 'w'
    try { turn = new Chess(startFen).turn() } catch { /* keep default */ }
    setUserColor(turn)
    setLastMove(null)
    setGame({ startFen, moves: [] })
  }, [])

  const exit = useCallback(() => {
    genRef.current++
    setGame(null)
    setLastMove(null)
  }, [])

  const applyUserMove = useCallback((from: string, to: string): boolean => {
    const current = gameRef.current
    if (current == null) return false
    const c = replay(current)
    if (c.turn() !== userColorRef.current) return false
    try {
      const m = c.move({ from, to, promotion: 'q' })
      if (!m) return false
      setGame({ ...current, moves: [...current.moves, m.san] })
      setLastMove({ from: m.from, to: m.to })
      return true
    } catch {
      return false
    }
  }, [])

  // Engine reply: fires whenever the board lands on a position where it's the engine's turn and
  // the game isn't over. Guarded by genRef so a reply from a superseded session is dropped.
  useEffect(() => {
    if (game == null) return
    const c = replay(game)
    if (c.isGameOver() || c.turn() === userColor) return
    const gen = genRef.current
    let cancelled = false
    requestPlayMove(c.fen(), 500).then((uci) => {
      if (cancelled || gen !== genRef.current) return
      if (!uci) return
      try {
        const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
        if (!m) return
        setGame({ ...game, moves: [...game.moves, m.san] })
        setLastMove({ from: m.from, to: m.to })
      } catch { /* illegal engine move (shouldn't happen) — leave the turn to the user */ }
    })
    return () => { cancelled = true }
  }, [game, userColor, requestPlayMove])

  return {
    active,
    fen,
    userColor,
    isUserTurn,
    engineThinking,
    gameOver,
    resultText,
    finalCp,
    lastMove,
    moveCount,
    start,
    exit,
    applyUserMove,
  }
}
