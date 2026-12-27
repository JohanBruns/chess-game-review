// chess.com's Game Review verdict for every ply of eight of my own games, read off the review
// page on 2026-12-27: "<class> <eval after the move>", White's view, in game order. Mate evals
// (M5) carry no side. 'Tricky' is a chess.com class we don't have. The games' engine evals are
// the parity fixtures of the same id.
export const CHESS_COM_VERDICTS: Record<string, string> = {
  '186802407056':
    'Book +0.32|Book +1.00|Book +0.78|Book +0.84|Good +0.14|Good +0.84|Excellent +0.72|' +
    'Good +1.25|Good +0.70|Good +1.24|Excellent +1.19|Blunder +6.63|Miss +1.44|Miss +3.46|' +
    'Inaccuracy +1.86|Blunder +6.34|Miss +2.16|Blunder +6.21|Miss +1.74|Best +1.74|' +
    'Inaccuracy +0.94|Good +1.40|Mistake -0.34|Excellent -0.13|Blunder -5.12|Miss -0.73|' +
    'Blunder -6.97|Miss +1.19|Best +1.19|Good +1.49|Mistake -1.69|Inaccuracy -0.88|' +
    'Excellent -1.08|Mistake +3.98|Good +3.57|Mistake +8.91|Brilliant +7.46|Good +8.81|' +
    'Best +8.81|Mistake +12.0|Best +12.0|Forced +12.0|Excellent +11.8|Excellent +12.1|' +
    'Excellent +10.4|Forced +10.4|Best +10.4|Best +10.4|Best +10.4|Best +10.4|Best +10.4|' +
    'Best +10.4|Best +10.4|Excellent +12.3|Best +12.3|Mistake +12.4|Best +12.4',
  '187087528140':
    'Book +0.32|Book +0.37|Book +0.33|Book +0.33|Book +0.32|Good +0.99|Excellent +0.83|' +
    'Best +0.83|Good +0.17|Inaccuracy +1.20|Inaccuracy +0.34|Best +0.34|Mistake -1.73|' +
    'Great -1.73|Best -1.73|Best -1.73|Best -1.73|Inaccuracy -1.09|Inaccuracy -1.66|Best -1.66|' +
    'Inaccuracy -3.01|Miss -0.90|Blunder -9.54|Great -8.84|Mistake -10.4|Best -10.4|Best -10.4|' +
    'Best -10.4|Best -10.4|Best -10.4|Best -10.4|Excellent -10.3|Good M6|Best M5|Inaccuracy M2|' +
    'Best M1|Forced M1|Best 0-1',
  '187351960754':
    'Book +0.32|Book +0.62|Book +0.57|Book +0.71|Book +0.71|Book +0.72|Book +0.22|Book +0.22|' +
    'Excellent -0.02|Best -0.02|Excellent -0.23|Good +0.31|Excellent +0.01|Best +0.01|' +
    'Inaccuracy -0.91|Best -0.91|Best -0.91|Good -0.35|Excellent -0.36|Good -0.01|Best -0.01|' +
    'Excellent +0.11|Excellent +0.02|Best +0.02|Best +0.02|Excellent +0.07|Good -0.30|Good +0.24|' +
    'Mistake -1.67|Good -1.13|Mistake -3.44|Great -3.44|Best -3.44|Inaccuracy -2.28|' +
    'Blunder -6.62|Miss -0.26|Miss -6.02|Blunder +0.29|Miss -2.45|Miss -0.23|Miss -2.80|' +
    'Miss -0.47|Miss -3.30|Miss +0.31|Miss -5.02|Great -5.02|Best -5.02|Blunder +8.13|' +
    'Great +8.13|Forced +8.13|Best +8.13|Mistake M2|Best M1|Forced M1|Best 1-0',
  '188017195752':
    'Book +0.21|Book +0.26|Book +0.09|Book +0.43|Best +0.43|Excellent +0.56|Excellent +0.24|' +
    'Book +0.24|Best +0.24|Best +0.24|Excellent +0.08|Excellent +0.32|Excellent +0.08|Best +0.08|' +
    'Excellent -0.23|Excellent -0.12|Excellent -0.40|Best -0.40|Mistake -2.84|Great -2.84|' +
    'Best -2.84|Best -2.84|Best -2.84|Best -2.84|Inaccuracy -3.85|Best -3.85|Best -3.85|' +
    'Excellent -3.66|Best -3.66|Best -3.66|Best -3.66|Inaccuracy -2.16|Blunder -9.99|Great -9.99|' +
    'Best -9.99|Best -9.99|Best -9.99|Excellent -9.30|Best -9.30|Excellent -8.78|Excellent -8.84|' +
    'Excellent -8.64|Best -8.64|Excellent -8.49|Excellent -8.72|Excellent -8.30|Best -8.30|' +
    'Inaccuracy -5.93|Good -7.07|Good -6.30|Best -6.30|Inaccuracy -4.78|Best -4.78|' +
    'Excellent -4.76|Mistake -6.83|Best -6.83|Good -7.91|Best -7.91|Best -7.91|Excellent -7.64|' +
    'Good -8.96|Best -8.96|Best -8.96|Excellent -8.57|Mistake -8.76|Best -8.76|Excellent -8.81|' +
    'Excellent -8.52|Best -8.52|Great -8.52|Mistake -8.98|Best -8.98|Best -8.98|Best -8.98|' +
    'Excellent -9.14|Blunder +7.64|Great +7.06|Good +8.11|Miss +3.29|Blunder +7.80|Miss +3.36|' +
    'Blunder +8.32|Miss +3.18|Blunder +7.54|Excellent +7.03|Excellent +7.64|Best +7.64|' +
    'Excellent +7.74|Excellent +7.20|Excellent +7.70|Best +7.70|Excellent +8.36|Excellent +8.00|' +
    'Excellent +8.70|Blunder +0.05|Blunder M2|Miss +8.65|Best +8.65|Blunder +0.05|Blunder M2|' +
    'Miss +0.01|Blunder M1|Great 1-0',
  '188329539748':
    'Book +0.37|Book +0.37|Book +0.31|Book +0.31|Book +0.31|Book +0.40|Book +0.27|' +
    'Inaccuracy +1.19|Excellent +1.02|Best +1.02|Best +1.02|Best +1.02|Best +1.02|Best +1.02|' +
    'Inaccuracy +0.30|Best +0.30|Good -0.05|Excellent +0.15|Excellent 0.00|Best 0.00|Best 0.00|' +
    'Blunder +10.5|Great +10.5|Forced +10.5|Best +10.5|Best +10.5|Excellent +10.4|Best +10.4|' +
    'Excellent +10.1|Best +10.1|Excellent +9.80|Best +9.80|Excellent +9.73|Excellent +10.1|' +
    'Best +10.1|Excellent +10.2|Excellent +9.47|Excellent +9.66|Best +9.66|Best +9.66|Best +9.66|' +
    'Best +9.66|Best +9.66|Forced +9.66|Excellent +9.50|Good M6|Best M5|Best M5|Excellent M5|' +
    'Excellent M4|Excellent M4|Best M4|Best M3',
  '189547222114':
    'Book +0.32|Book +0.45|Book +0.37|Book +0.37|Good +0.02|Mistake +3.40|Miss +1.48|Best +1.48|' +
    'Excellent +1.36|Inaccuracy +2.20|Excellent +2.19|Mistake +4.97|Best +4.97|Inaccuracy +5.95|' +
    'Mistake +2.34|Inaccuracy +3.61|Mistake +1.61|Mistake +8.54|Great +8.54|Best +8.54|' +
    'Great +8.54|Mistake +9.78|Best +9.78|Excellent +10.2|Best +10.2|Excellent +10.2|Best +10.2|' +
    'Excellent +12.1|Best +12.1|Best +12.1|Excellent +11.7|Excellent +12.6|Inaccuracy +6.90|' +
    'Forced +6.90|Great +6.90|Mistake +8.90|Mistake -0.47|Miss +5.17|Miss -1.20|Inaccuracy 0.00|' +
    'Best 0.00|Good +0.78|Best +0.78|Inaccuracy +1.77|Mistake +0.54|Great +0.54|Best +0.54|' +
    'Miss +6.59|Miss +0.95|Best +0.95|Inaccuracy 0.00|Miss +10.3|Best +10.3|Mistake M3|' +
    'Miss +11.4|Good M4|Excellent M6|Inaccuracy M1|Miss M10|Best M10',
  '189920089090':
    'Book +0.17|Book +0.17|Book +0.09|Book +0.35|Book 0.00|Book 0.00|Book 0.00|Book +0.18|' +
    'Best +0.18|Excellent +0.46|Good -0.23|Best -0.23|Excellent -0.44|Best -0.44|Mistake -1.69|' +
    'Miss -0.23|Best -0.23|Blunder +8.11|Great +8.11|Excellent +8.95|Good +7.60|Best +7.60|' +
    'Excellent +7.44|Best +7.44|Excellent +7.38|Excellent +7.42|Blunder +2.61|Best +2.61|' +
    'Best +2.61|Good +3.07|Mistake +1.50|Blunder M5|Miss +1.68|Good +2.01|Mistake 0.00|' +
    'Miss +1.63|Good +1.29|Blunder +12.7|Brilliant +12.7|Best +12.7|Excellent +12.0|Best +12.0|' +
    'Great +12.0|Mistake M1|Best 1-0',
  '190986597684':
    'Book +0.17|Book +0.17|Book -0.08|Book -0.08|Book -0.08|Book -0.08|Excellent -0.30|' +
    'Excellent -0.22|Mistake -1.91|Miss -0.40|Good -0.99|Good -0.67|Inaccuracy -1.65|Best -1.65|' +
    'Best -1.65|Inaccuracy -1.00|Good -1.39|Best -1.39|Best -1.39|Tricky -0.68|Blunder -5.78|' +
    'Miss -1.41|Best -1.41|Good -0.89|Great -0.89|Best -0.89|Mistake -3.10|Brilliant -3.10|' +
    'Mistake -6.17|Excellent -5.82|Best -5.82|Great -5.82|Best -5.82|Excellent -5.73|Good -6.62|' +
    'Best -6.62|Best -6.62|Excellent -6.61|Good -7.89|Best -7.89|Good -9.53|Best -9.53|' +
    'Best -9.53|Blunder +7.85|Best +7.85|Good +9.09|Mistake +4.95|Mistake +7.96',
}
