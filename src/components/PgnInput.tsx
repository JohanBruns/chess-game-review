import { useEffect, useRef, useState } from 'react'

interface PgnInputProps {
  onLoad: (pgn: string) => void
  error: string | null
}

export function PgnInput({ onLoad, error }: PgnInputProps) {
  const [value, setValue] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)

  // Opens on a tap: on a low phone it would otherwise appear unseen behind the bottom bar.
  useEffect(() => {
    textRef.current?.focus({ preventScroll: true })
    rootRef.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  return (
    <div ref={rootRef} className="flex flex-col gap-2 shrink-0 max-md:scroll-mb-[calc(57px+env(safe-area-inset-bottom))]">
      <textarea
        ref={textRef}
        className="h-24 resize-none bg-black/20 text-white font-mono text-base md:text-xs p-2 rounded-[5px] border border-white/10 placeholder:text-white/40 focus:outline-none focus:border-cc-green"
        placeholder="Paste PGN or chess.com game link…"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        spellCheck={false}
      />
      <div className="flex flex-col gap-1">
        <button
          className="cc-btn-primary h-10 rounded-[5px] text-sm font-semibold disabled:opacity-40 whitespace-nowrap"
          disabled={value.trim() === ''}
          onClick={() => onLoad(value)}
        >
          Load
        </button>
        {error && (
          <span className="text-cc-red text-[11px] leading-tight">{error}</span>
        )}
      </div>
    </div>
  )
}
