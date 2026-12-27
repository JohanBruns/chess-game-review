import { useEffect, useRef } from 'react'
import type { Move } from 'chess.js'
import type { MoveAnalysis } from '../lib/analysis/classify'
import { CLASS_ICON } from '../lib/analysis/classIcons'
import { classTextColor } from '../lib/analysis/classColors'
import { formatMoveTime } from '../lib/analysis/clocks'
import { MARKED_CLASSES, moveRows, splitSan } from '../lib/analysis/moveDisplay'

interface MoveListProps {
  moves: Move[]
  currentPly: number
  onSelectPly: (ply: number) => void
  moveAnalyses: MoveAnalysis[] | null
  keyMoments?: Set<number>
  // Per-ply time spent (seconds), same 0-based indexing as moveAnalyses/moves (parseClocks/
  // moveTimes in clocks.ts) — null entries (no %clk data) render no time label.
  moveTimeSeconds?: (number | null)[]
  // chess.com hides move times in the guided-review move list but the setup chapter keeps them.
  // Defaults to showing them; the review chapter passes false.
  showMoveTimes?: boolean
  // Retry-at-key-moments: called with the move's 0-based moveIndex (the position BEFORE the
  // move, unlike onSelectPly's 1-based ply which is the position after it).
  onRetry?: (moveIndex: number) => void
}

export function MoveList({
  moves,
  currentPly,
  onSelectPly,
  moveAnalyses,
  keyMoments,
  moveTimeSeconds,
  showMoveTimes = true,
  onRetry,
}: MoveListProps) {
  const listRef = useRef<HTMLDivElement | null>(null)
  const selectedRef = useRef<HTMLButtonElement | null>(null)

  // Keep the selected move visible by scrolling the list itself — not scrollIntoView, which
  // would also scroll the page on phones, where the list grows with the page instead.
  const showSelected = () => {
    const list = listRef.current
    const selected = selectedRef.current
    if (!list || !selected) return
    const l = list.getBoundingClientRect()
    const s = selected.getBoundingClientRect()
    if (s.top < l.top) list.scrollTop -= l.top - s.top
    else if (s.bottom > l.bottom) list.scrollTop += s.bottom - l.bottom
  }
  useEffect(showSelected, [currentPly])

  // Turning a phone or tablet shows the hidden list again (at the top) or makes it lower.
  const isEmpty = moves.length === 0
  useEffect(() => {
    if (!listRef.current) return
    const observer = new ResizeObserver(showSelected)
    observer.observe(listRef.current)
    return () => observer.disconnect()
  }, [isEmpty])

  if (isEmpty) {
    return (
      <div className="flex-1 min-h-0 flex items-center justify-center text-cc-text-faint text-xs italic">
        No moves loaded
      </div>
    )
  }

  // Row geometry measured against chess.com's move list (1440x900): 30px rows with 15px side
  // padding, the move number in the first 40px, White's move from +40px and Black's from +140px,
  // and every second row lifted by a faint 2% white tint.
  return (
    <div ref={listRef} className="flex-1 min-h-[120px] short:min-h-[60px] overflow-y-auto">
      {moveRows(moves).map(({ moveNumber, whitePly, blackPly }) => (
        <div
          key={moveNumber}
          className={`group h-[30px] flex items-center pl-[15px] pr-2 ${moveNumber % 2 === 0 ? 'bg-white/2' : ''}`}
        >
          <span className="w-[25px] shrink-0 text-[13px] font-semibold text-white/50 select-none">
            {moveNumber}.
          </span>
          <span className="w-[100px] shrink-0 min-w-0">
            {whitePly === null ? (
              <span className="ml-[22px] px-1 text-[13px] text-white/50">…</span>
            ) : (
              <MoveButton
                san={moves[whitePly - 1].san}
                ply={whitePly}
                currentPly={currentPly}
                onClick={onSelectPly}
                selectedRef={selectedRef}
                analysis={moveAnalyses?.[whitePly - 1] ?? null}
                isKeyMoment={keyMoments?.has(whitePly - 1) ?? false}
                timeSeconds={showMoveTimes ? moveTimeSeconds?.[whitePly - 1] ?? null : null}
                onRetry={onRetry}
              />
            )}
          </span>
          <span className="flex-1 min-w-0">
            {blackPly !== null && (
              <MoveButton
                san={moves[blackPly - 1].san}
                ply={blackPly}
                currentPly={currentPly}
                onClick={onSelectPly}
                selectedRef={selectedRef}
                analysis={moveAnalyses?.[blackPly - 1] ?? null}
                isKeyMoment={keyMoments?.has(blackPly - 1) ?? false}
                timeSeconds={showMoveTimes ? moveTimeSeconds?.[blackPly - 1] ?? null : null}
                onRetry={onRetry}
              />
            )}
          </span>
        </div>
      ))}
    </div>
  )
}

interface MoveButtonProps {
  san: string
  ply: number
  currentPly: number
  onClick: (ply: number) => void
  selectedRef: React.RefObject<HTMLButtonElement | null>
  analysis: MoveAnalysis | null
  isKeyMoment: boolean
  timeSeconds?: number | null
  onRetry?: (moveIndex: number) => void
}

function MoveButton({ san, ply, currentPly, onClick, selectedRef, analysis, isKeyMoment, timeSeconds, onRetry }: MoveButtonProps) {
  const isActive = ply === currentPly
  const marked = analysis != null && MARKED_CLASSES.has(analysis.classification)
  const { figurine, text } = splitSan(san)

  // chess.com keeps a 20px gutter left of every SAN for the classification icon, so marked and
  // unmarked moves stay aligned; the selected move gets a 14% white chip with a 3px bottom edge.
  return (
    <span className="flex items-center gap-0.5">
      <span className="w-5 h-[18px] shrink-0 flex items-center">
        {marked && (
          <img
            src={CLASS_ICON[analysis!.classification]}
            alt={analysis!.classification}
            title={analysis!.classification}
            className="w-[18px] h-[18px]"
          />
        )}
      </span>
      <button
        ref={isActive ? selectedRef : null}
        className={`h-6 px-1 rounded-[2px] text-[13px] font-bold leading-6 transition-colors flex items-center whitespace-nowrap ${
          isActive ? 'bg-white/14 border-b-[3px] border-white/10 leading-[21px] text-white' : 'hover:bg-white/7'
        } ${marked || isActive ? '' : 'text-white/72'}`}
        style={marked && !isActive ? { color: classTextColor(analysis!.classification) } : undefined}
        onClick={() => onClick(ply)}
      >
        {figurine && <span className="mr-px text-[15px] leading-none">{figurine}</span>}
        {text}
      </button>
      {timeSeconds != null && (
        <span className="text-[10px] text-white/50 tabular-nums">
          {formatMoveTime(timeSeconds)}
        </span>
      )}
      {/* Hover-revealed with a mouse; always shown (and a little larger) on touch screens, which
          have no hover to reveal it with. */}
      {isKeyMoment && (
        onRetry ? (
          <button
            onClick={() => onRetry(ply - 1)}
            title="Try this move yourself"
            className="px-1 -mx-0.5 text-[11px] text-cc-red/70 hover:text-cc-red opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-100 [@media(hover:none)]:text-[13px] [@media(hover:none)]:min-w-6 [@media(hover:none)]:h-6 transition-opacity"
          >
            ⚡
          </button>
        ) : (
          <span className="text-[11px] text-cc-red/70 opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity">⚡</span>
        )
      )}
    </span>
  )
}
