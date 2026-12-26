import type { Opening } from '../lib/analysis/openings'

interface OpeningBadgeProps {
  opening: Opening | null
  className?: string
}

export function OpeningBadge({ opening, className = 'px-4 pb-3 truncate' }: OpeningBadgeProps) {
  if (!opening) return null
  return (
    <div className={`shrink-0 text-[13px] text-white/72 ${className}`}>
      <span className="text-white/50 mr-1">{opening.eco}</span>
      {opening.name}
    </div>
  )
}
