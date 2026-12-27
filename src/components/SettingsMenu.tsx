import { useModalDialog } from '../hooks/useModalDialog'
import type { ReviewSettings } from '../lib/settings'
import { SharePushSetup } from './SharePushSetup'

interface SettingsMenuProps {
  open: boolean
  onClose: () => void
  settings: ReviewSettings
  onChange: (patch: Partial<ReviewSettings>) => void
}

const HINT = 'block text-xs text-cc-text-dim'

const TOGGLES: { key: keyof ReviewSettings; label: string; hint?: string }[] = [
  { key: 'showBestMoveArrow', label: 'Best move arrow' },
  { key: 'showBoardBadges', label: 'Board badges' },
  { key: 'showThreatArrow', label: 'Threat arrow' },
  { key: 'showEngineLines', label: 'Engine lines', hint: 'Shown in the Analysis view' },
  { key: 'coachEnabled', label: 'Coach' },
  { key: 'soundEnabled', label: 'Sound' },
  { key: 'autoplay', label: 'Autoplay (Review)' },
  { key: 'autoAnalyze', label: 'Analyze games automatically' },
  { key: 'openNewestGame', label: 'Open my newest game on start' },
]

// chess.com-style gear settings modal (a bottom sheet on phones, in thumb reach): persisted toggles (via useSettings/localStorage) for the
// dead-feature wiring this phase turns on (engine lines, threat arrow) plus the review-as/depth
// selectors. Reuses ThemePicker's overlay-modal shell rather than a small popover — this repo has
// no existing popover primitive and the toggle count doesn't fit comfortably in one anyway.
export function SettingsMenu({ open, onClose, settings, onChange }: SettingsMenuProps) {
  const dialogRef = useModalDialog(open, onClose)

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center md:p-4"
      // preventDefault: the press would otherwise take the focus from the button it returns to.
      onMouseDown={e => { e.preventDefault(); onClose() }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        tabIndex={-1}
        className="w-full md:max-w-sm max-h-[85vh] overflow-y-auto rounded-t-xl md:rounded-lg border border-cc-border bg-cc-panel shadow-2xl pb-[env(safe-area-inset-bottom)] md:pb-0 animate-sheet-up md:animate-none outline-none"
        onMouseDown={e => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 border-b border-cc-border bg-cc-panel">
          <h2 className="text-sm font-semibold text-cc-text">Settings</h2>
          <button
            className="px-3 py-2 -my-1 md:px-2 md:py-1 md:my-0 rounded text-cc-text-dim hover:bg-cc-surface hover:text-cc-text text-base md:text-sm"
            onClick={onClose}
            title="Close (Esc)"
          >
            ✕
          </button>
        </div>

        <div className="p-4 space-y-4">
          <section className="space-y-1.5">
            {TOGGLES.map(({ key, label, hint }) => (
              <label
                key={key}
                className="flex items-center justify-between gap-3 px-1 py-2.5 md:py-1 rounded hover:bg-cc-surface/60 cursor-pointer"
              >
                <span className="text-sm text-cc-text">
                  {label}
                  {hint && <span className={HINT}>{hint}</span>}
                </span>
                <input
                  type="checkbox"
                  checked={settings[key] as boolean}
                  onChange={e => onChange({ [key]: e.target.checked })}
                  className="accent-cc-green w-5 h-5 md:w-4 md:h-4"
                />
              </label>
            ))}
          </section>

          <section className="space-y-1.5 pt-2 border-t border-cc-border/60">
            <div className="flex items-center justify-between gap-3 px-1">
              <span className="text-sm text-cc-text">Review as</span>
              <select
                value={settings.reviewAs}
                onChange={e => onChange({ reviewAs: e.target.value as ReviewSettings['reviewAs'] })}
                className="bg-cc-surface text-cc-text text-base md:text-sm rounded px-2 py-1 border border-cc-border"
              >
                <option value="both">Both</option>
                <option value="white">White</option>
                <option value="black">Black</option>
              </select>
            </div>
            <div className="flex items-center justify-between gap-3 px-1">
              <span className="text-sm text-cc-text">
                Analysis
                <span className={HINT}>Applies from the next analysis</span>
              </span>
              <select
                value={settings.depth}
                onChange={e => onChange({ depth: Number(e.target.value) as ReviewSettings['depth'] })}
                className="bg-cc-surface text-cc-text text-base md:text-sm rounded px-2 py-1 border border-cc-border"
              >
                <option value={12}>Fast</option>
                <option value={15}>Balanced</option>
                <option value={18}>Deep</option>
              </select>
            </div>
          </section>

          <SharePushSetup />
        </div>
      </div>
    </div>
  )
}
