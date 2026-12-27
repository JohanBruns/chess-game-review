import type { MoveAnalysis } from './classify'
import { isWhiteMove } from './side'

export interface GameRatingInput {
  analyses: MoveAnalysis[]
  player: 'white' | 'black'
  accuracy: number | null
  // The player's own rating going into the game (PGN header) — chess.com's anchor, see below.
  playerElo?: number
  opponentElo?: number
}

// chess.com's Game Rating ("performance rating") is "determined by comparing the quality of your
// moves to what is expected from a player at your rating level" (chess.com Help Center, "How is
// Game Rating calculated in Game Review?"). So with a known rating the estimate starts from that
// rating and moves by how far the accuracy lies above or below the typical accuracy at that
// rating — a Bayesian update: the rating is the prior, the game's accuracy the evidence.
//
//   shift  = SLOPE(rating, moves) · (accuracy − typicalAccuracy(rating))
//   rating = anchor + ANCHOR_OFFSET + SHIFT_LIMIT · tanh(shift / SHIFT_LIMIT)
//
// SLOPE is the posterior weight of one accuracy point: accuracy scatters a lot between games of
// equally rated beginners (±18 points at 200) and little between masters (±7.5 at 2600+), so one
// point above expectation says ~14 Elo at 400 but ~47 at 2800. Fewer moves → noisier accuracy →
// smaller slope. SHIFT_LIMIT bounds how far a single game can move away from the rating (a
// ~3000 player's deliberate 15 % game still came out at 2300).
//
// typicalAccuracy and its spread: chess.com's own accuracies by rating, rapid + blitz, ~4,000
// reviewed games from the public API (2026-12). PRIOR_SD, ANCHOR_OFFSET and SHIFT_LIMIT: fitted
// to the real chess.com Game Ratings known so far (gameRatingCalibration.test.ts): the best fit
// to the forum-reported values that keeps the error on the 2026 calibration points at its
// minimum (forum error 192 → 125, 2026 points unchanged). Few points, so expect them to move as
// calibration points are added.
//
// Time control is deliberately not an input. Typical accuracy does differ by time class (bullet
// ~78 % vs rapid ~89 % at 2600), but separate bullet/blitz/rapid curves fit the known chess.com
// Game Ratings no better (mean error 100 vs 108 on six values, incl. a bullet game), and chess.com
// users report the Game Rating ignores time control (forum "Is the game rating taking into
// account time control?", 2026-11).
const TYPICAL_ACCURACY: [elo: number, accuracy: number][] = [
  [200, 65.7],
  [600, 70.4],
  [1000, 73.6],
  [1400, 76.8],
  [1800, 79.8],
  [2200, 83.2],
  [2600, 86.0],
  [3000, 88.0],
]
// Robust standard deviation (IQR / 1.349) of one game's accuracy among players of that rating.
const ACCURACY_SPREAD: [elo: number, sd: number][] = [
  [200, 18.0],
  [600, 15.1],
  [1000, 12.3],
  [1400, 11.5],
  [1800, 11.0],
  [2200, 9.6],
  [2600, 7.5],
  [3000, 7.4],
]
// Typical accuracy gained per Elo across the table above (~1 point per 125 Elo).
const ACCURACY_PER_ELO = 0.008
// The spread above is for a typical game: ~30 rated moves per player (benchmark median).
const TYPICAL_RATED_MOVES = 30
const PRIOR_SD = 725
const ANCHOR_OFFSET = 105
const SHIFT_LIMIT = 900

// Without any rating (bare PGN): monotone piecewise-linear accuracy% → Elo table, a rough fit
// to chess.com's published Game Rating examples. Below the first accuracy point the rating
// clamps to the first Elo point; above the last, to the last.
const ACCURACY_ELO_TABLE: [accuracy: number, elo: number][] = [
  [50, 250],
  [60, 600],
  [70, 950],
  [78, 1350],
  [85, 1750],
  [90, 2050],
  [94, 2350],
  [97, 2600],
  [99, 2850],
  [100, 3100],
]

// Piecewise-linear interpolation over an ascending [x, y] table, clamped at both ends.
function interpolate(table: [number, number][], x: number): number {
  if (x <= table[0][0]) return table[0][1]
  for (let i = 0; i < table.length - 1; i++) {
    const [xLo, yLo] = table[i]
    const [xHi, yHi] = table[i + 1]
    if (x <= xHi) return yLo + ((x - xLo) / (xHi - xLo)) * (yHi - yLo)
  }
  return table[table.length - 1][1]
}

export function typicalAccuracy(elo: number): number {
  return interpolate(TYPICAL_ACCURACY, elo)
}

// Elo per accuracy point above/below typicalAccuracy, for a player of this rating whose
// accuracy rests on `ratedMoves` moves.
export function accuracySlope(elo: number, ratedMoves: number): number {
  const spread = interpolate(ACCURACY_SPREAD, elo) * Math.sqrt(TYPICAL_RATED_MOVES / Math.max(1, ratedMoves))
  const priorVar = PRIOR_SD ** 2
  return (priorVar * ACCURACY_PER_ELO) / (priorVar * ACCURACY_PER_ELO ** 2 + spread ** 2)
}

// Table path only: per-classification Elo adjustment, applied per occurrence and normalized by
// the number of rated (non-Book/Forced) moves — a single blunder in a 15-move game hurts far
// more than one in an 80-move game.
const CLASS_ADJUSTMENT: Partial<Record<MoveAnalysis['classification'], number>> = {
  Blunder: -40,
  Miss: -30,
  Mistake: -20,
  Brilliant: 30,
  Great: 15,
}

const RATING_MIN = 100
// chess.com shows Game Ratings above 3500 (3550 for a 96.9 % game), so the cap only guards
// against nonsense; SHIFT_LIMIT is what bounds the anchored model.
const RATING_MAX = 4000
const ROUND_TO = 50

export function estimateGameRating(input: GameRatingInput): number | null {
  const { analyses, player, accuracy, playerElo, opponentElo } = input
  if (accuracy == null) return null

  const playerMoves = analyses.filter(a =>
    isWhiteMove(a.moveIndex, a.color) === (player === 'white') &&
    a.classification !== 'Book' && a.classification !== 'Forced',
  )

  // Players are paired by rating, so the opponent's rating stands in when the player's own
  // is missing.
  const anchor = playerElo ?? opponentElo
  let rating: number
  if (anchor != null) {
    const shift = accuracySlope(anchor, playerMoves.length) * (accuracy - typicalAccuracy(anchor))
    rating = anchor + ANCHOR_OFFSET + SHIFT_LIMIT * Math.tanh(shift / SHIFT_LIMIT)
  } else {
    let adjustment = 0
    if (playerMoves.length > 0) {
      let adjustmentSum = 0
      for (const move of playerMoves) adjustmentSum += CLASS_ADJUSTMENT[move.classification] ?? 0
      adjustment = adjustmentSum / playerMoves.length
    }
    rating = interpolate(ACCURACY_ELO_TABLE, accuracy) + adjustment
  }

  rating = Math.min(RATING_MAX, Math.max(RATING_MIN, rating))
  return Math.round(rating / ROUND_TO) * ROUND_TO
}
