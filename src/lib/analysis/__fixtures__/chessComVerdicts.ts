// chess.com's Game Review verdict for every ply of 29 games, read off the review
// page on 2026-12-27: "<class> <eval after the move>", White's view, in game order. Mate evals
// (M5) carry no side. 'Tricky' is a chess.com class we don't have. The games' engine evals are
// the parity fixtures of the same id.
export const CHESS_COM_VERDICTS: Record<string, string> = {
  '136213844018':
    'Book +0.32|Book +0.83|Book +0.83|Book +0.83|Book +0.80|Book +0.80|Book +0.57|Book +0.57|' +
    'Good +0.35|Best +0.35|Best +0.35|Mistake +0.99|Miss -0.01|Best -0.01|Best -0.01|' +
    'Excellent +0.06|Good -0.15|Excellent -0.13|Mistake -1.52|Best -1.52|Best -1.52|Best -1.52|' +
    'Good -1.81|Best -1.81|Best -1.81|Inaccuracy -1.35|Mistake -6.40|Excellent -4.95|Best -4.95|' +
    'Inaccuracy -2.55|Best -2.55|Best -2.55|Inaccuracy -5.42|Good -4.06|Best -4.06|Best -4.06|' +
    'Excellent -4.07|Best -4.07|Excellent -4.69|Best -4.69|Excellent -4.88|Great -4.88|' +
    'Excellent -5.79|Best -5.79|Excellent -7.52|Good -4.83|Good -7.87|Excellent -4.97|' +
    'Excellent -6.38|Brilliant -6.38|Best -6.38|Good -3.85|Best -3.85|Best -3.85|Best -3.85|' +
    'Best -3.85|Good -5.79|Best -5.79|Best -5.79|Best -5.79|Excellent -10.5|Best -10.5|' +
    'Mistake M2|Best M1',
  '170666529854':
    'Book +0.21|Book +0.21|Book +0.21|Book +0.21|Book +0.16|Book +0.16|Book +0.03|Book +0.03|' +
    'Book +0.03|Inaccuracy +0.96|Excellent +0.81|Best +0.81|Great +0.81|Blunder M3|Best M2',
  '170984117356':
    'Book +0.17|Book +0.17|Book +0.02|Book +0.02|Book -0.49|Book -0.49|Excellent -0.69|' +
    'Good -0.09|Excellent -0.21|Best -0.21|Mistake -1.70|Best -1.70|Inaccuracy -2.73|Great -2.73|' +
    'Mistake -6.07|Miss -3.75|Best -3.75|Inaccuracy -2.66|Good -3.32|Best -3.32|Blunder -8.37|' +
    'Miss -2.86|Good -3.61|Best -3.61|Best -3.61|Mistake -1.87|Best -1.87|Good -1.47|' +
    'Mistake -6.11|Miss -1.61|Good -2.14|Good -1.57|Best -1.57|Excellent -1.39|Best -1.39|' +
    'Blunder +8.53|Miss -5.11|Good -4.38|Best -4.38|Best -4.38|Best -4.38|Blunder M10|Great M9|' +
    'Excellent M3|Best M2|Forced M2|Brilliant M1|Forced M1|Best 1-0',
  '170988770322':
    'Book +0.17|Book +0.17|Good -0.35|Best -0.35|Best -0.35|Best -0.35|Excellent -0.41|' +
    'Best -0.41|Good -1.00|Inaccuracy 0.00|Best 0.00|Blunder +8.69|Great +8.69|Excellent +10.1|' +
    'Miss -0.30|Great -0.21|Great -0.21|Best -0.21|Mistake -4.34|Best -4.34|Mistake -6.89|' +
    'Miss -3.82|Best -3.82|Mistake -0.51|Best -0.51|Good -0.14|Good -0.56|Best -0.56|Best -0.56|' +
    'Excellent -0.46|Best -0.46|Good -0.12|Excellent -0.31|Good +0.20|Mistake -2.42|Great -2.42|' +
    'Mistake -5.65|Best -5.65|Best -5.65|Blunder -0.43|Best -0.43|Good -0.03|Best -0.03|' +
    'Excellent -0.02|Best -0.02|Best -0.02|Excellent -0.06|Good +0.35|Blunder -4.20|Great -4.20|' +
    'Mistake -9.25|Miss -4.35|Good -4.84|Mistake -0.84|Miss -6.02|Great -6.02|Best -6.02|' +
    'Excellent -5.99|Good -6.56|Best -6.56|Inaccuracy -8.99|Best -8.99|Best -8.99|Good -7.22|' +
    'Best -7.22|Best -7.22|Good -9.09|Best -9.09|Best -9.09|Best -9.09|Best -9.09|' +
    'Excellent -9.06|Mistake -13.0|Best -13.0|Excellent -13.3|Excellent -13.1|Best -13.1|' +
    'Excellent -12.9|Excellent -13.3|Best -13.3|Best -13.3|Best -13.3|Best -13.3|Excellent -13.0|' +
    'Best -13.0|Excellent -12.9|Best -12.9|Best -12.9|Excellent -13.1|Excellent -12.4|' +
    'Forced -12.4|Excellent -9.70|Good M5|Best M4|Best M4|Excellent M4|Forced M4|Excellent M4|' +
    'Excellent M3|Good M5|Forced M5|Excellent M5|Best M5|Best M4|Best M4|Best M3|Best M3|' +
    'Excellent M3',
  '171190174548':
    'Book +0.16|Book +0.16|Book +0.16|Book +0.16|Book +0.16|Book +0.35|Book -0.03|Book +0.52|' +
    'Excellent +0.40|Mistake +1.65|Great +1.60|Miss +4.00|Good +3.11|Excellent +3.44|Best +3.44|' +
    'Mistake +6.55|Best +6.55|Best +6.55|Mistake +4.31|Mistake +6.67|Mistake +0.45|Best +0.45|' +
    'Excellent +0.23|Tricky +0.92|Blunder -6.00|Miss +0.95|Blunder -7.71|Best -7.71|' +
    'Excellent -8.13|Good -7.17|Best -7.17|Mistake -1.92|Mistake -5.27|Blunder -0.99|Best -0.99|' +
    'Best -0.99|Best -0.99|Best -0.99|Good -1.25|Excellent -1.21|Inaccuracy -2.09|Mistake +1.66|' +
    'Great +1.66|Best +1.66|Best +1.66|Inaccuracy +3.03|Mistake +0.76|Best +0.76|Excellent +0.48|' +
    'Best +0.48|Best +0.48|Mistake +3.53|Good +2.71|Inaccuracy +3.87|Great +3.87|Best +3.87|' +
    'Mistake +0.42|Great +0.42|Mistake -1.52|Best -1.52|Mistake -5.69|Miss +0.58|Best +0.58|' +
    'Blunder +8.59|Great +8.59|Mistake +9.17|Best +9.17|Best +9.17|Best +9.17|Best +9.17|' +
    'Excellent +9.11|Best +9.11|Excellent +9.08|Excellent +9.25',
  '171330597782':
    'Book +0.17|Book +0.17|Good -0.46|Best -0.46|Best -0.46|Best -0.46|Blunder -8.21|Great -8.21|' +
    'Best -8.21|Best -8.21|Excellent -8.33|Excellent -7.75|Excellent -8.12|Excellent -7.60|' +
    'Good -9.08|Excellent -8.68|Excellent -9.38|Best -9.38|Excellent -10.8|Excellent -9.29|' +
    'Best -9.29|Best -9.29|Excellent -9.95|Excellent -9.00|Excellent -10.7|Good -7.89|Good -10.8|' +
    'Excellent -10.1|Best -10.1|Excellent -9.67|Best -9.67|Excellent -9.41|Best -9.41|' +
    'Excellent -9.10|Best -9.10|Excellent -8.88|Best -8.88|Best -8.88|Best -8.88|Best -8.88|' +
    'Best -8.88|Excellent -8.78|Excellent -8.80|Best -8.80|Excellent -8.87|Best -8.87|Best -8.87|' +
    'Best -8.87|Excellent -8.98|Best -8.98|Excellent -9.28|Excellent -8.85|Excellent -8.94|' +
    'Good -7.17|Best -7.17|Best -7.17|Best -7.17|Blunder -2.98|Inaccuracy -4.36|Mistake -1.33|' +
    'Miss -5.04|Best -5.04|Mistake -8.10|Great -8.10|Best -8.10|Excellent -8.03|Excellent -8.99|' +
    'Best -8.99|Excellent -9.00|Best -9.00|Excellent -9.42|Best -9.42|Best -9.42|Excellent -9.30|' +
    'Best -9.30|Excellent -9.24|Excellent -9.49|Excellent -9.30|Excellent -9.38|Best -9.38|' +
    'Best -9.38|Best -9.38|Mistake -9.92|Excellent -9.64|Excellent -9.68|Best -9.68|' +
    'Excellent -9.73|Best -9.73|Excellent -9.87|Excellent -9.66|Excellent -9.72|Excellent -9.70|' +
    'Good M9|Good -9.70|Best -9.70|Best -9.70|Best -9.70|Best -9.70|Excellent -9.99|Best -9.99|' +
    'Excellent -10.0|Excellent -9.90|Excellent -11.1|Excellent -9.99|Best -9.99|Excellent -9.98|' +
    'Best -9.98|Excellent -9.92|Excellent -12.9|Excellent -12.9|Best -12.9|Excellent -12.8|' +
    'Best -12.8|Best -12.8|Best -12.8|Best -12.8|Best -12.8|Excellent -12.8|Excellent -12.8|' +
    'Best -12.8|Excellent -12.9|Excellent -12.8|Good M6|Best M5|Excellent M4|Excellent M5|' +
    'Excellent M3|Excellent M4|Excellent M3|Best M2|Best M2|Best M1|Forced M1|Excellent M1|' +
    'Best M1|Miss M2|Best M2|Best M1|Best M1|Excellent M1|Forced M1|Excellent M1|Best M1|' +
    'Best 0-1',
  '171688809516':
    'Book +0.32|Book +0.70|Book +0.70|Book +0.70|Book +0.70|Book +0.70|Book +0.70|Book +0.70|' +
    'Book +0.51|Book +0.79|Brilliant +0.52|Excellent +0.55|Best +0.55|Best +0.55|Best +0.55|' +
    'Excellent +0.60|Excellent +0.37|Good +0.71|Best +0.71|Mistake +6.64|Great +6.64|' +
    'Mistake +8.98|Excellent +8.29|Mistake +11.1|Excellent +10.3|Excellent +10.3|Miss -0.57|' +
    'Inaccuracy +0.79|Best +0.79|Mistake +3.36|Blunder -6.68|Miss +8.33|Great +8.33|Best +8.33|' +
    'Best +8.33|Mistake M2|Best M1',
  '172187507640':
    'Book +0.17|Book +0.17|Book +0.11|Book +0.11|Book -0.15|Book +0.44|Good -0.05|Good +0.45|' +
    'Good +0.06|Good +0.74|Good +0.23|Excellent +0.37|Excellent +0.16|Best +0.16|Best +0.16|' +
    'Excellent +0.45|Excellent +0.37|Good +0.76|Best +0.76|Good +1.16|Good +0.72|Excellent +0.84|' +
    'Best +0.84|Great +0.84|Best +0.84|Blunder +5.36|Miss +1.74|Miss +7.65|Brilliant +7.65|' +
    'Best +7.65|Mistake +4.84|Inaccuracy +6.47|Excellent +6.32|Mistake +9.33|Mistake +5.27|' +
    'Mistake M8|Best M7|Inaccuracy M1|Best 1-0',
  '172536947728':
    'Book +0.17|Book +0.17|Good -0.42|Best -0.42|Mistake -1.98|Miss -0.67|Miss -1.84|Miss -0.61|' +
    'Excellent -0.62|Good -0.28|Excellent -0.30|Excellent -0.09|Best -0.09|Mistake +2.40|' +
    'Inaccuracy +1.62|Blunder +8.05|Miss -7.02|Miss +5.09|Miss -11.5|Great -11.1|Forced -11.1|' +
    'Blunder +1.63|Great +1.63|Best +1.63|Forced +1.63|Great +1.63|Mistake -0.06|Good +0.50|' +
    'Inaccuracy -0.39|Mistake +1.19|Mistake -2.04|Mistake -0.69|Mistake -7.07|Miss -4.22|' +
    'Best -4.22|Mistake -0.64|Excellent -0.75|Best -0.75|Miss -7.29|Great -7.27|Excellent -7.49|' +
    'Best -7.49|Good -8.89|Best -8.89|Best -8.89|Good -7.05|Inaccuracy -9.99|Excellent -9.83|' +
    'Mistake -10.0|Excellent -9.93|Mistake -10.2|Best -10.2|Best -10.2|Best -10.2|Best -10.2|' +
    'Best -10.2|Best -10.2|Best -10.2|Excellent -10.4|Best -10.4|Excellent -10.6|Excellent -10.4|' +
    'Excellent -10.4|Good -8.69|Best -8.69|Excellent -8.43|Excellent -9.61|Best -9.61|' +
    'Excellent -9.67|Excellent -9.48|Excellent -10.9|Best -10.9|Best -10.9|Excellent -10.5|' +
    'Excellent -10.5|Inaccuracy -7.00|Good -8.69|Mistake -3.62|Blunder -10.8|Excellent -9.74|' +
    'Mistake -10.5|Best -10.5|Mistake -10.6|Excellent -10.5|Best -10.5|Excellent -10.3|' +
    'Best -10.3|Best -10.3|Excellent -10.7|Best -10.7|Excellent -10.9|Excellent -10.8|Best -10.8|' +
    'Best -10.8|Excellent -10.8|Excellent -10.5|Excellent -10.9|Excellent -10.7|Good M6|' +
    'Good -10.3|Excellent -11.1|Excellent -10.6|Excellent -10.6|Best -10.6|Excellent -10.8|' +
    'Best -10.8|Best -10.8|Best -10.8|Good M13|Best M12|Excellent M7|Best M6|Best M6|Best M5|' +
    'Best M5|Best M4|Best M4|Excellent M4|Best M4|Excellent M4|Best M4|Excellent M4|Best M4|' +
    'Excellent M4|Best M4|Best M3|Best M3|Excellent M3|Best M3|Best M2|Best M2|Excellent M2|' +
    'Best M2|Excellent M2|Best M2|Best M1|Forced M1|Best 0-1',
  '172856746274':
    'Book +0.17|Book +0.17|Book +0.11|Book +0.11|Book -0.20|Book -0.20|Book -0.20|Mistake +3.45|' +
    'Inaccuracy +2.05|Best +2.05|Best +2.05|Excellent +2.31|Good +1.85|Mistake +4.72|Miss +0.27|' +
    'Blunder +6.51|Best +6.51|Inaccuracy +10.5|Blunder -6.25|Miss +8.54|Best +8.54|' +
    'Excellent +8.77|Best +8.77|Excellent +10.0|Best +10.0|Best +10.0|Excellent +9.29|' +
    'Excellent +10.1|Mistake +6.04|Inaccuracy +8.86|Best +8.86|Best +8.86|Best +8.86|Best +8.86|' +
    'Best +8.86|Best +8.86|Best +8.86|Best +8.86|Best +8.86|Excellent +8.91|Best +8.91|' +
    'Excellent +9.01|Best +9.01|Mistake +12.4|Brilliant +12.4|Mistake +12.7|Great +12.7|' +
    'Best +12.7|Best +12.7|Excellent +13.3|Excellent +11.1|Best +11.1|Excellent +10.9|Best +10.9|' +
    'Excellent +10.6|Best +10.6|Excellent +10.2|Excellent +10.4|Excellent +10.1|Good M5|' +
    'Good +10.0|Excellent +10.6|Best +10.6|Best +10.6|Excellent +10.3|Excellent +10.7|' +
    'Excellent +10.4|Good M6|Excellent M6|Best M6|Best M5|Best M5|Best M4|Best M4|Best M3|' +
    'Best M3|Best M2|Excellent M1|Best 1-0',
  '184266701180':
    'Book +0.32|Book +0.40|Book +0.38|Book +0.38|Best +0.38|Best +0.38|Excellent +0.12|' +
    'Best +0.12|Good -0.68|Inaccuracy +0.26|Inaccuracy -0.61|Excellent -0.36|Best -0.36|' +
    'Mistake +1.23|Inaccuracy +0.30|Inaccuracy +1.01|Good +0.60|Great +0.60|Best +0.60|' +
    'Best +0.60|Best +0.60|Mistake +4.88|Great +4.88|Best +4.88|Excellent +4.75|Excellent +5.05|' +
    'Best +5.05|Inaccuracy +7.05|Mistake +3.13|Best +3.13|Excellent +3.01|Best +3.01|Good +2.39|' +
    'Good +3.10|Mistake +1.23|Excellent +1.41|Best +1.41|Inaccuracy +2.71|Mistake +1.01|' +
    'Mistake +8.72|Best +8.72|Mistake M3|Best M2|Best M2|Miss +10.5|Mistake +12.4|' +
    'Excellent +11.9|Good M5|Good +14.8|Good M4|Best M3|Inaccuracy M1|Miss +13.2|Forced +13.2|' +
    'Excellent +11.5|Excellent +12.6|Best +12.6|Good M11|Best M10|Excellent M9|Good +11.8|' +
    'Good M8|Best M7|Excellent M6|Excellent M7|Excellent M5|Best M4|Best M4|Best M3|Best M3|' +
    'Best M2|Best M2|Miss +11.9|Mistake M2|Miss M8|Best M8|Best M7|Best M7|Best M6|Best M6|' +
    'Best M5|Best M5|Excellent M6|Best M6|Best M5|Excellent M4|Excellent M5|Excellent M3|' +
    'Excellent M3|Best M3|Excellent M3|Best M3|Best M2|Best M2|Best M1|Best M1|Best 1-0',
  '184611401806':
    'Book +0.32|Book +0.40|Inaccuracy -0.76|Best -0.76|Good -1.00|Inaccuracy +0.18|Best +0.18|' +
    'Blunder +7.84|Great +7.84|Best +7.84|Good +7.08|Best +7.08|Best +7.08|Good +8.20|Good +7.08|' +
    'Good +8.10|Best +8.10|Excellent +8.13|Best +8.13|Best +8.13|Best +8.13|Excellent +8.62|' +
    'Good +7.51|Excellent +8.25|Excellent +7.99|Excellent +8.12|Good +6.91|Best +6.91|' +
    'Mistake +4.61|Miss +7.29|Blunder -0.29|Great -0.29|Best -0.29|Excellent -0.22|Good -0.79|' +
    'Blunder +9.57|Great +9.57|Excellent +9.85|Best +9.85|Excellent +9.89|Excellent +9.77|' +
    'Excellent +9.87|Excellent +9.66|Best +9.66|Best +9.66|Mistake +9.75|Best +9.75|' +
    'Excellent +10.4|Excellent +10.4|Best +10.4|Excellent +10.2|Excellent +11.0|Best +11.0|' +
    'Mistake M2|Miss -0.02|Great -0.02|Forced -0.02|Best -0.02|Forced -0.02|Best -0.02|' +
    'Forced -0.02|Excellent 0.00|Forced 0.00|Best 0.00',
  '188905362084':
    'Book +0.17|Book +0.17|Good -0.34|Best -0.34|Best -0.34|Best -0.34|Blunder -7.92|Great -7.92|' +
    'Excellent -8.21|Best -8.21|Excellent -9.21|Best -9.21|Best -9.21|Good -7.70|Best -7.70|' +
    'Great -7.70|Good -8.71|Blunder -1.71|Blunder -9.61|Great -9.61|Excellent -9.91|' +
    'Excellent -8.95|Best -8.95|Best -8.95|Excellent -9.52|Best -9.52|Excellent -9.68|' +
    'Excellent -9.43|Best -9.43|Inaccuracy -6.96|Best -6.96|Blunder +8.52|Great +8.52|' +
    'Excellent +9.10|Blunder -2.52|Great -2.52|Best -2.52|Blunder +9.57|Great +9.57|Best +9.57|' +
    'Excellent +8.91|Best +8.91|Best +8.91|Best +8.91|Excellent +8.14|Best +8.14|Excellent +7.89|' +
    'Best +7.89|Excellent +7.81|Excellent +8.03|Excellent +7.45|Best +7.45|Mistake +4.91|' +
    'Mistake +7.41|Best +7.41|Best +7.41|Blunder -9.51|Best -9.51|Best -9.51|Best -9.51|' +
    'Mistake -11.9|Best -11.9',
  '147779282758':
    'Book +0.21|Book +1.68|Book +1.68|Book +1.68|Book +1.68|Excellent +1.72|Good +1.32|' +
    'Best +1.32|Inaccuracy +0.76|Best +0.76|Excellent +0.45|Excellent +0.57|Good +0.10|' +
    'Good +0.45|Excellent +0.27|Excellent +0.30|Excellent +0.01|Best +0.01|Blunder -6.98|' +
    'Brilliant -6.98|Excellent -7.05|Best -7.05|Inaccuracy -9.44|Best -9.44|Excellent -9.75|' +
    'Best -9.75|Excellent -9.87|Excellent -9.56|Excellent -9.71|Best -9.71|Best -9.71|Best -9.71|' +
    'Best -9.71|Excellent -9.46|Best -9.46|Excellent -9.43|Excellent -9.61|Excellent -9.16|' +
    'Best -9.16|Best -9.16|Mistake -9.38|Best -9.38|Mistake -10.2|Best -10.2|Best -10.2|' +
    'Excellent -10.1|Mistake -11.5|Excellent -10.3|Best -10.3|Excellent -10.2|Best -10.2|' +
    'Best -10.2|Good M5|Best M4',
  '173412280300':
    'Book +0.21|Book +0.21|Book +0.21|Book +0.21|Book +0.14|Mistake +2.22|Miss +0.45|Best +0.45|' +
    'Best +0.45|Best +0.45|Best +0.45|Excellent +0.74|Best +0.74|Mistake +2.30|Great +2.30|' +
    'Best +2.30|Mistake +0.29|Miss +2.00|Mistake +0.13|Miss +1.70|Inaccuracy +0.72|' +
    'Inaccuracy +1.33|Inaccuracy +0.33|Excellent +0.43|Mistake -1.73|Miss +0.62|Best +0.62|' +
    'Mistake +1.94|Best +1.94|Good +2.65|Best +2.65|Best +2.65|Best +2.65|Inaccuracy +3.66|' +
    'Blunder -7.51|Brilliant -7.23|Mistake -7.92|Mistake +7.90|Blunder -8.26|Miss +7.78|' +
    'Miss -8.55|Great -8.55|Mistake -12.1|Good -8.86|Excellent -8.97|Best -8.97|Mistake -10.4|' +
    'Best -10.4|Best -10.4|Good -7.85|Best -7.85|Best -7.85|Best -7.85|Excellent -7.58|' +
    'Excellent -7.84|Best -7.84|Mistake -8.46|Best -8.46|Excellent -8.56|Best -8.56|' +
    'Excellent -8.73|Excellent -8.69|Excellent -9.17|Excellent -9.08|Excellent -9.12|' +
    'Excellent -9.00|Excellent -9.25|Excellent -9.16|Excellent -9.59|Excellent -9.20|Best -9.20|' +
    'Excellent -9.19|Excellent -9.41|Excellent -9.27|Excellent -10.4|Excellent -9.73|' +
    'Mistake -10.3|Best -10.3|Best -10.3|Excellent -10.2|Excellent -10.7|Best -10.7|' +
    'Excellent -10.9|Best -10.9|Excellent -11.1|Best -11.1|Excellent -11.2|Best -11.2',
  '184149603540':
    'Book +0.09|Book +0.16|Good -0.34|Best -0.34|Inaccuracy -1.11|Best -1.11|Mistake -2.73|' +
    'Best -2.73|Excellent -2.83|Inaccuracy -1.73|Mistake -4.85|Inaccuracy -2.91|Good -3.65|' +
    'Good -2.99|Inaccuracy -4.00|Inaccuracy -2.19|Inaccuracy -3.63|Mistake -0.95|' +
    'Inaccuracy -1.86|Mistake -0.05|Mistake -6.25|Blunder -1.31|Miss -5.49|Miss -1.30|Miss -11.7|' +
    'Excellent -10.2|Excellent -12.7|Excellent -11.3|Mistake -11.5|Good -8.30|Best -8.30|' +
    'Best -8.30|Good -10.2|Mistake 0.00|Blunder -9.10|Inaccuracy -6.37|Best -6.37|Good -5.61|' +
    'Best -5.61|Mistake -0.47|Inaccuracy -1.24|Blunder +9.88|Miss -0.72|Blunder +7.80|' +
    'Great +7.80|Best +7.80|Blunder -5.84|Miss +5.74|Blunder -9.30|Brilliant -9.30|Best -9.30|' +
    'Best -9.30|Best -9.30|Great -9.30|Best -9.30|Best -9.30|Excellent -10.3|Best -10.3|' +
    'Forced -10.3|Miss -4.31|Mistake -5.59|Great -5.59|Inaccuracy -6.66|Best -6.66|Best -6.66|' +
    'Best -6.66|Best -6.66|Excellent -6.65|Good -7.45|Best -7.45|Excellent -7.54|Best -7.54|' +
    'Best -7.54|Best -7.54|Mistake -9.73|Inaccuracy -6.07|Mistake -10.0|Miss -5.65|' +
    'Inaccuracy -7.76|Best -7.76|Mistake -9.04|Excellent -8.14|Best -8.14|Forced -8.14|' +
    'Mistake -8.67|Best -8.67|Excellent -9.49|Best -9.49|Excellent -9.59|Best -9.59|' +
    'Excellent -9.73|Excellent -9.45|Excellent -9.71|Excellent -8.66|Excellent -9.43|' +
    'Excellent -9.05|Best -9.05|Excellent -9.03|Mistake -9.68|Best -9.68|Good M4|Excellent M5|' +
    'Inaccuracy M1|Best 0-1',
  '171655051226':
    'Book +0.17|Book +0.17|Book -0.09|Best -0.09|Excellent -0.27|Best -0.27|Excellent -0.31|' +
    'Excellent 0.00|Good -0.48|Excellent -0.41|Excellent -0.42|Best -0.42|Excellent -0.61|' +
    'Good -0.02|Inaccuracy -1.30|Inaccuracy -0.23|Best -0.23|Mistake +1.94|Miss -0.16|' +
    'Blunder +5.32|Best +5.32|Best +5.32|Great +5.32|Good +6.18|Best +6.18|Best +6.18|Best +6.18|' +
    'Excellent +6.41|Best +6.41|Good +7.59|Good +6.34|Best +6.34|Forced +6.34|Best +6.34|' +
    'Best +6.34|Mistake +8.26|Best +8.26|Mistake +11.6|Best +11.6|Excellent +11.6|Mistake 0.00|' +
    'Great 0.00|Forced 0.00|Best 0.00|Mistake -2.30|Best -2.30|Best -2.30|Good -1.75|' +
    'Mistake -7.69|Miss -4.03|Mistake -7.27|Miss -4.36|Mistake -8.59|Good -7.02|Inaccuracy -9.89|' +
    'Mistake -5.35|Inaccuracy -6.30|Excellent -6.11|Best -6.11|Mistake -3.96|Mistake -8.47|' +
    'Miss -3.55|Best -3.55|Mistake -0.01|Miss -4.14|Miss -0.44|Miss -7.55|Blunder 0.00|Best 0.00|' +
    'Blunder +3.58|Miss -7.72|Great -7.72|Good -8.93|Excellent -8.73|Excellent -9.69|Best -9.69|' +
    'Best -9.69|Best -9.69|Best -9.69|Great -9.69',
  '172657036964':
    'Book +0.17|Book +0.17|Good -0.42|Best -0.42|Inaccuracy -1.61|Inaccuracy -0.60|Best -0.60|' +
    'Good -0.16|Mistake -9.10|Great -9.10|Mistake -9.74|Inaccuracy -6.80|Inaccuracy -9.66|' +
    'Best -9.66|Best -9.66|Best -9.66|Mistake -10.1|Miss -0.98|Great -0.98|Best -0.98|Best -0.98|' +
    'Blunder +9.16|Great +9.16|Best +9.16|Excellent +8.89|Excellent +8.91|Excellent +8.47|' +
    'Best +8.47|Excellent +7.88|Excellent +8.70|Blunder M2|Brilliant M1|Forced M1|Best 0-1',
  '173675004502':
    'Book +0.17|Book +0.17|Book +0.03|Book +0.12|Excellent -0.18|Best -0.18|Best -0.18|' +
    'Excellent +0.04|Best +0.04|Excellent +0.08|Best +0.08|Excellent +0.12|Excellent +0.07|' +
    'Good +0.56|Best +0.56|Best +0.56|Best +0.56|Best +0.56|Excellent +0.42|Excellent +0.47|' +
    'Good -0.12|Excellent +0.02|Good -0.52|Best -0.52|Mistake -2.52|Good -2.06|Best -2.06|' +
    'Excellent -1.83|Blunder -9.44|Good -8.18|Mistake -9.36|Miss -0.66|Great -0.66|Good +0.15|' +
    'Good -0.47|Good +0.02|Best +0.02|Blunder +6.73|Miss +0.73|Best +0.73|Best +0.73|' +
    'Blunder +5.00|Miss +0.01|Best +0.01|Great +0.01|Best +0.01|Best +0.01|Excellent +0.03|' +
    'Best +0.03|Best +0.03|Best +0.03|Miss +6.80|Miss +2.42|Mistake +4.93|Best +4.93|' +
    'Mistake +8.55|Great +8.55|Best +8.55|Best +8.55|Best +8.55|Best +8.55|Excellent +9.36|' +
    'Excellent +9.28|Excellent +9.48|Excellent +9.24|Excellent +9.90|Excellent +9.21|' +
    'Excellent +9.24|Best +9.24|Best +9.24|Best +9.24|Best +9.24|Best +9.24|Inaccuracy M9|' +
    'Best M8|Excellent M4|Excellent M4|Inaccuracy M1|Miss M2|Forced M2|Good M3|Best M3|Best M2|' +
    'Forced M2|Best M1|Forced M1|Miss M2|Forced M2|Miss M4|Best M4|Best M3|Best M3|Excellent M3|' +
    'Forced M3|Best M2|Excellent M1|Best 1-0',
  '174288505864':
    'Book +0.32|Book +0.62|Book +0.57|Book +0.71|Book +0.71|Book +0.86|Book +0.42|Mistake +2.32|' +
    'Good +1.78|Best +1.78|Good +1.31|Mistake +5.17|Great +5.17|Best +5.17|Good +4.68|Good +5.54|' +
    'Good +5.15|Mistake +11.0|Best +11.0|Best +11.0|Good +7.60|Best +7.60|Best +7.60|' +
    'Excellent +8.12|Good +6.73|Best +6.73|Best +6.73|Mistake +9.66|Excellent +9.61|Best +9.61|' +
    'Best +9.61|Mistake +10.5|Best +10.5|Mistake +11.5|Best +11.5|Best +11.5|Best +11.5|' +
    'Best +11.5|Excellent +10.9|Excellent +11.0|Excellent +10.6|Best +10.6|Excellent +10.3|' +
    'Best +10.3|Excellent +10.3|Best +10.3|Excellent +10.0|Best +10.0|Excellent +9.79|' +
    'Mistake +10.2|Excellent +9.89|Excellent +10.3|Excellent +10.3|Excellent +10.7|' +
    'Excellent +9.96|Excellent +10.4|Best +10.4|Best +10.4|Excellent +10.2|Excellent +10.5|' +
    'Best +10.5|Excellent +10.6|Excellent +10.6|Best +10.6|Excellent +9.66|Best +9.66|Good +7.67|' +
    'Best +7.67|Best +7.67|Good +8.60|Best +8.60|Excellent +8.67|Best +8.67|Best +8.67|' +
    'Best +8.67|Excellent +8.75|Blunder -8.75|Great -8.75|Excellent -8.96|Best -8.96|Best -8.96|' +
    'Inaccuracy -6.17|Best -6.17|Inaccuracy -4.95|Mistake -9.07|Best -9.07|Best -9.07|' +
    'Mistake -4.17|Best -4.17|Great -4.17|Inaccuracy -5.38|Best -5.38|Best -5.38|' +
    'Inaccuracy -4.06|Inaccuracy -5.61|Great -5.61|Best -5.61|Great -5.61|Inaccuracy -7.08|' +
    'Great -7.08|Excellent -7.25|Blunder 0.00|Miss -6.94|Best -6.94|Best -6.94|Mistake 0.00|' +
    'Great 0.00|Best 0.00',
  '183964542178':
    'Book +0.32|Book +0.66|Book +0.66|Book +0.66|Book +0.66|Inaccuracy +1.30|Inaccuracy +0.20|' +
    'Excellent +0.37|Best +0.37|Excellent +0.50|Excellent +0.36|Best +0.36|Good -0.06|' +
    'Mistake +1.64|Miss -0.14|Best -0.14|Excellent -0.16|Good +0.55|Best +0.55|Best +0.55|' +
    'Good +0.14|Best +0.14|Excellent -0.06|Best -0.06|Excellent -0.29|Blunder +7.91|Miss +3.88|' +
    'Mistake +8.53|Great +8.53|Best +8.53|Best +8.53|Excellent +8.63|Best +8.63|Best +8.63|' +
    'Best +8.63|Excellent +9.63|Best +9.63|Best +9.63|Excellent +8.58|Excellent +9.55|' +
    'Mistake +5.73|Mistake +8.79|Excellent +8.77|Excellent +10.3|Best +10.3|Forced +10.3|' +
    'Best +10.3|Mistake M3|Best M2|Excellent M1|Miss M2|Forced M2|Best M1|Best M1|Best 1-0',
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
