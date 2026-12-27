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
  // chess.com's class and displayed eval (pawns, White's view) after each ply, where they were
  // read move by move. 'Tricky' is a chess.com class we don't have.
  moves?: [cls: MoveClass | 'Tricky', evalAfter: number][]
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
  {
    // cmujizi (379) vs jojo2go (397), 5 min blitz, White lost on time after 24...R8d2+. The app
    // showed accuracy 85.6 / 50.0 and Game Rating 1800 / 250 here (old formulas, depth 18).
    // chess.com's evals of clear advantages run 1.6-2x ours (near equality they agree), so its
    // classes are stricter there. A steeper win% curve alone is not the fix: on 88 reviewed
    // games of this player it made the accuracy worse (MAE 3.7 -> 5.2 at twice the slope, the
    // accuracy curve refitted for both).
    id: '190986597684',
    readOn: '2026-12-27',
    white: {
      accuracy: 66.0,
      gameRating: 550,
      counts: {
        Brilliant: 0, Great: 1, Book: 3, Best: 8, Excellent: 1, Good: 5,
        Inaccuracy: 1, Mistake: 4, Miss: 0, Blunder: 1,
      },
    },
    black: {
      accuracy: 67.6,
      gameRating: 600,
      counts: { // plus 1 Tricky
        Brilliant: 1, Great: 1, Book: 3, Best: 6, Excellent: 4, Good: 3,
        Inaccuracy: 1, Mistake: 1, Miss: 2, Blunder: 1,
      },
    },
    moves: [
      ['Book', 0.17], ['Book', 0.17], ['Book', -0.08], ['Book', -0.08],
      ['Book', -0.08], ['Book', -0.08], ['Excellent', -0.30], ['Excellent', -0.22],
      ['Mistake', -1.91], ['Miss', -0.40], ['Good', -0.99], ['Good', -0.67],
      ['Inaccuracy', -1.65], ['Best', -1.65], ['Best', -1.65], ['Inaccuracy', -1.00],
      ['Good', -1.39], ['Best', -1.39], ['Best', -1.39], ['Tricky', -0.68],
      ['Blunder', -5.78], ['Miss', -1.41], ['Best', -1.41], ['Good', -0.89],
      ['Great', -0.89], ['Best', -0.89], ['Mistake', -3.10], ['Brilliant', -3.10],
      ['Mistake', -6.17], ['Excellent', -5.82], ['Best', -5.82], ['Great', -5.82],
      ['Best', -5.82], ['Excellent', -5.73], ['Good', -6.62], ['Best', -6.62],
      ['Best', -6.62], ['Excellent', -6.61], ['Good', -7.89], ['Best', -7.89],
      ['Good', -9.53], ['Best', -9.53], ['Best', -9.53], ['Blunder', 7.85],
      ['Best', 7.85], ['Good', 9.09], ['Mistake', 4.95], ['Mistake', 7.96],
    ],
  },
  {
    // The worked example in chess.com's Help Center article "How is Game Rating calculated in
    // Game Review?" (screenshot, 2026-02): an anonymous 2391 vs NM Sam Copeland (2404), 3+0
    // blitz, White resigned. Identified by ratings, side, time control and the per-class
    // counts (32 moves each). The public API still stores this game's original-review
    // accuracies (70.91 / 87.09); the values below are the article's later review.
    id: '136213844018',
    readOn: '2026-12-06',
    white: {
      accuracy: 75.7,
      gameRating: 2200,
      counts: {
        Brilliant: 0, Great: 0, Best: 11, Excellent: 3, Good: 3, Book: 4,
        Inaccuracy: 7, Mistake: 3, Miss: 0, Blunder: 1,
      },
    },
    black: {
      accuracy: 88.4,
      gameRating: 2650,
      counts: {
        Brilliant: 1, Great: 3, Best: 14, Excellent: 1, Good: 3, Book: 4,
        Inaccuracy: 6, Mistake: 0, Miss: 0, Blunder: 0,
      },
    },
  },
]

// Weaker evidence: Game Ratings other people reported in chess.com forum threads, with
// chess.com's accuracy but without per-class counts or frozen evals — so only the rating model
// (gameRating.ts fed chess.com's accuracy) can be checked against them. Older reviews may come
// from an earlier version of chess.com's model, and the same game reviewed twice has shown
// different numbers (app vs web), so these are tracked but not fitted.
export interface ModelOnlyPoint {
  source: string
  playerElo: number
  opponentElo: number
  // chess.com's accuracy for this side, and the player's moves after the opening book.
  accuracy: number
  ratedMoves: number
  gameRating: number
}

export const MODEL_ONLY_POINTS: ModelOnlyPoint[] = [
  // Elroch (1352) vs CendreMagicien (1412), 2+1 bullet, game 141397243364, reviewed in the
  // phone app (forum "Accuracy versus game rating", 2025-08-02, post #8). 61 moves each.
  { source: '141397243364 white (2025-08)', playerElo: 1352, opponentElo: 1412, accuracy: 89.4, ratedMoves: 57, gameRating: 2100 },
  { source: '141397243364 black (2025-08)', playerElo: 1412, opponentElo: 1352, accuracy: 82.5, ratedMoves: 57, gameRating: 2000 },
  // One imported game reviewed twice with edited rating headers (forum "Another perfect game of
  // chess, but why only 2650 rating??", 2024-01-14, post #17): the anchoring experiment. Move
  // count not given; 30 assumed.
  { source: 'imported, both 1000, winner (2024-01)', playerElo: 1000, opponentElo: 1000, accuracy: 90.2, ratedMoves: 30, gameRating: 1600 },
  { source: 'imported, both 1000, loser (2024-01)', playerElo: 1000, opponentElo: 1000, accuracy: 81, ratedMoves: 30, gameRating: 1350 },
  { source: 'imported, both 2000, winner (2024-01)', playerElo: 2000, opponentElo: 2000, accuracy: 90.2, ratedMoves: 30, gameRating: 2450 },
  { source: 'imported, both 2000, loser (2024-01)', playerElo: 2000, opponentElo: 2000, accuracy: 81, ratedMoves: 30, gameRating: 2100 },
]
