import type { MoveClass } from '../classify'

// Real chess.com Game Review values, read off the live review page, to calibrate our Game
// Rating (gameRating.ts) and accuracy against. Each game's engine evals are frozen in
// parity/<id>.json (captured with `npm run capture:parity -- <id>`), so the comparison in
// gameRatingCalibration.test.ts replays the exact app pipeline without an engine.
//
// Add a point whenever a fresh chess.com review is available (the free account's daily Game
// Review limit also blocks re-opening old reviews, so each point has to be read on the day the
// review is opened).

export interface ChessComSide {
  accuracy: number
  gameRating: number
  counts: Partial<Record<MoveClass, number>>
}

export interface CalibrationPoint {
  id: string
  readOn: string
  white: ChessComSide
  black: ChessComSide
}

export const CALIBRATION_POINTS: CalibrationPoint[] = [
  {
    // brosnanvanheerden (717) vs jojo2go (791), 10 min rapid, White resigned after 31...Bxc3.
    // Accuracies cross-checked against the public API's `accuracies` (71.35 / 76.52).
    id: '188905362084',
    readOn: '2026-12-06',
    white: {
      accuracy: 71.3,
      gameRating: 800,
      counts: {
        Brilliant: 0, Great: 2, Book: 1, Best: 10, Excellent: 10, Good: 2,
        Inaccuracy: 0, Mistake: 2, Miss: 0, Blunder: 4,
      },
    },
    black: {
      accuracy: 76.5,
      gameRating: 900,
      counts: {
        Brilliant: 0, Great: 4, Book: 1, Best: 16, Excellent: 4, Good: 1,
        Inaccuracy: 1, Mistake: 1, Miss: 0, Blunder: 3,
      },
    },
  },
]
