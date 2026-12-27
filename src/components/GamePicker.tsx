import { useState, useRef, useEffect, useCallback } from 'react'
import { PgnInput } from './PgnInput'
import { readStorage, writeStorage, USERNAME_KEY } from '../lib/storage'
import { useLatestRequest } from '../hooks/useLatestRequest'
import { containsGame, fetchRecentGames, RecentGamesError, type ChessComGame } from '../lib/chesscom'

interface GamePickerProps {
  // side is the color `username` played in the selected game, when known (chess.com game
  // selection) — lets the caller orient the board with the reviewed player at the bottom.
  // note names the game that was picked for the user ("Analyze last game"); see `note` below.
  onLoad: (pgn: string, side?: 'white' | 'black', note?: string) => void
  // Call before looking up a game to load: the returned check is false once another game was
  // loaded meanwhile, by whatever way.
  watchLoads: () => () => boolean
  error: string | null
  // The note the game on the board was loaded with. The parent keeps it: a cached analysis opens
  // the summary, which replaces this picker, right away.
  note: string | null
  // A chess.com game link is being resolved to a PGN (see App's handleLoadInput).
  loading?: boolean
  initialUsername?: string | null
  autoFetch?: boolean
  // The main action, drawn above the loading controls. Gets the "newest game" load, whose result
  // says whether a game was loaded.
  renderPrimary: (lastGame: { load: () => Promise<boolean>; available: boolean }) => React.ReactNode
}

const NO_GAMES = 'No games found for this month or last month.'

function fetchErrorText(e: unknown): string {
  return e instanceof RecentGamesError ? e.message : 'Failed to load games.'
}

const TIME_ICON: Record<string, string> = {
  bullet: '⚡',
  blitz: '⏱',
  rapid: '🐢',
  daily: '📅',
}

function getResult(game: ChessComGame, username: string): 'W' | 'L' | 'D' {
  const isWhite = game.white.username.toLowerCase() === username.toLowerCase()
  const myResult   = isWhite ? game.white.result : game.black.result
  const oppResult  = isWhite ? game.black.result : game.white.result
  if (myResult  === 'win') return 'W'
  if (oppResult === 'win') return 'L'
  return 'D'
}

function formatDate(ts: number): string {
  return new Date(ts * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

function formatDateTime(ts: number): string {
  return new Date(ts * 1000).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// navigator.clipboard is undefined outside secure contexts (e.g. the dev server over the LAN).
const canReadClipboard = typeof navigator !== 'undefined' && typeof navigator.clipboard?.readText === 'function'

export function GamePicker({ onLoad, watchLoads, error, note, loading, initialUsername, autoFetch, renderPrimary }: GamePickerProps) {
  const [username, setUsername] = useState<string>(
    () => readStorage(USERNAME_KEY) ?? '',
  )
  const [isLoading, setIsLoading] = useState(false)
  const [games, setGames] = useState<ChessComGame[]>([])
  const [showDropdown, setShowDropdown] = useState(false)
  const [showManual, setShowManual] = useState(false)
  const [fetchError, setFetchError] = useState<string | null>(null)

  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  // Phone keyboards like to add a space after the name.
  const playerName = username.trim()
  const startRequest = useLatestRequest()

  const handleUsernameChange = (val: string) => {
    setUsername(val)
    writeStorage(USERNAME_KEY, val)
    if (val.trim() === playerName) return
    // The list, shown or still on its way, belongs to the previous name.
    startRequest()
    setIsLoading(false)
    setGames([])
    setShowDropdown(false)
  }

  const handleFetch = useCallback(async () => {
    if (!playerName) return
    const isCurrent = startRequest()
    setIsLoading(true)
    setFetchError(null)
    setShowDropdown(false)
    try {
      const result = await fetchRecentGames(playerName)
      if (!isCurrent()) return
      if (result.length === 0) {
        setFetchError(NO_GAMES)
      } else {
        setGames(result)
        setShowDropdown(true)
      }
    } catch (e) {
      if (isCurrent()) setFetchError(fetchErrorText(e))
    } finally {
      if (isCurrent()) setIsLoading(false)
    }
  }, [playerName, startRequest])

  // Every load goes through here so an error from an earlier attempt can't sit above a game that
  // loaded fine.
  const load = (pgn: string, side?: 'white' | 'black', note?: string) => {
    setFetchError(null)
    setShowDropdown(false)
    onLoad(pgn, side, note)
  }

  const handleSelectGame = (game: ChessComGame) => {
    const isWhite = game.white.username.toLowerCase() === playerName.toLowerCase()
    load(game.pgn, isWhite ? 'white' : 'black')
  }

  const handleLastGame = async () => {
    const isCurrent = startRequest()
    const nothingLoaded = watchLoads()
    const isWanted = () => isCurrent() && nothingLoaded()
    setIsLoading(true)
    setFetchError(null)
    setShowDropdown(false)
    try {
      const [latest] = await fetchRecentGames(playerName)
      if (!isWanted()) return false
      if (!latest) {
        setFetchError(NO_GAMES)
        return false
      }
      // The archive can lag behind a game that just ended, so this may be the one before it —
      // name the game rather than let that pass unnoticed.
      const isWhite = latest.white.username.toLowerCase() === playerName.toLowerCase()
      const opponent = isWhite ? latest.black : latest.white
      load(
        latest.pgn,
        isWhite ? 'white' : 'black',
        `Loaded vs. ${opponent.username}, ${formatDateTime(latest.end_time)}. Just finished a game? chess.com can take a few minutes to list it.`,
      )
      return true
    } catch (e) {
      if (isWanted()) setFetchError(fetchErrorText(e))
      return false
    } finally {
      if (isCurrent()) setIsLoading(false)
    }
  }

  const handlePaste = async () => {
    setFetchError(null)
    setShowDropdown(false)
    let text: string
    try {
      // iOS only allows this directly inside the tap, and shows its own "Paste" confirmation.
      text = await navigator.clipboard.readText()
    } catch {
      setFetchError('Could not read the clipboard.')
      return
    }
    if (containsGame(text)) load(text)
    else setFetchError('No chess.com game link in the clipboard.')
  }

  // initialUsername arrives one render after mount (via the app's own URL-param effect),
  // so a lazy useState initializer alone won't catch it. Guard on a ref so it's only applied once.
  const appliedInitialUsernameRef = useRef<string | null | undefined>(undefined)
  useEffect(() => {
    if (initialUsername && appliedInitialUsernameRef.current !== initialUsername) {
      appliedInitialUsernameRef.current = initialUsername
      setUsername(initialUsername)
      writeStorage(USERNAME_KEY, initialUsername)
    }
  }, [initialUsername])

  const autoFetchedRef = useRef(false)
  useEffect(() => {
    if (autoFetch && !autoFetchedRef.current && playerName) {
      autoFetchedRef.current = true
      handleFetch()
    }
  }, [autoFetch, playerName, handleFetch])

  const displayError = fetchError ?? error
  const busy = isLoading || !!loading

  // On a low phone the message appears behind the bottom bar.
  const errorRef = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    errorRef.current?.scrollIntoView({ block: 'nearest' })
  }, [displayError])

  // Lives at the top of the sidebar's setup chapter (chess.com has no top bar — the page is just
  // board + sidebar), so the controls stack vertically in the sidebar's width. The username comes
  // last: it's typed once and then saved.
  return (
    <div ref={containerRef} className="relative shrink-0 flex flex-col gap-2 p-4 pb-3">
      {renderPrimary({ load: handleLastGame, available: !!playerName && !busy })}
      <div className="relative">
        <div className="flex gap-2">
          {canReadClipboard && (
            <button
              className="cc-btn-secondary flex-1 h-10 rounded-[5px] text-sm font-semibold disabled:opacity-40 whitespace-nowrap"
              disabled={busy}
              onClick={handlePaste}
            >
              Paste link
            </button>
          )}
          <button
            className="cc-btn-secondary flex-1 h-10 rounded-[5px] text-sm font-semibold disabled:opacity-40 whitespace-nowrap"
            disabled={!playerName || busy}
            onClick={handleFetch}
          >
            {isLoading ? 'Loading…' : 'Recent Games ▾'}
          </button>
          <button
            className={`cc-btn-secondary h-10 px-4 rounded-[5px] text-sm font-semibold whitespace-nowrap ${
              showManual ? 'text-white' : ''
            }`}
            aria-pressed={showManual}
            onClick={() => setShowManual(v => !v)}
          >
            PGN
          </button>
        </div>

        {/* ── Game dropdown ── */}
        {showDropdown && games.length > 0 && (
          <div className="absolute top-full mt-1 left-0 right-0 z-50 bg-[#262421] rounded-[5px] border border-white/10 shadow-xl max-h-80 overflow-y-auto">
            {games.map(game => {
              const isWhite = game.white.username.toLowerCase() === playerName.toLowerCase()
              const opponent = isWhite ? game.black : game.white
              const result = getResult(game, playerName)
              const resultCls =
                result === 'W' ? 'bg-cc-green text-white' :
                result === 'L' ? 'bg-cc-red text-white'    :
                                 'bg-cc-surface-hover text-white'
              return (
                <button
                  key={game.url}
                  className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-white/7 transition-colors text-xs border-b border-white/5 last:border-0"
                  onClick={() => handleSelectGame(game)}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-cc-text-faint"
                    style={{ backgroundColor: isWhite ? '#e9e9e8' : '#1a1a1a' }}
                  />
                  <span className="flex-1 text-cc-text truncate min-w-0">
                    vs.{' '}
                    <span className="font-medium">{opponent.username}</span>
                    <span className="text-cc-text-faint ml-1">({opponent.rating})</span>
                  </span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${resultCls}`}>
                    {result}
                  </span>
                  <span className="text-cc-text-dim shrink-0" title={game.time_class}>
                    {TIME_ICON[game.time_class] ?? game.time_class}
                  </span>
                  <span className="text-cc-text-faint shrink-0 w-16 text-right">
                    {formatDate(game.end_time)}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>
      <input
        type="text"
        className="h-10 w-full bg-black/20 text-white text-base md:text-sm px-3 rounded-[5px] border border-white/10 placeholder:text-white/40 focus:outline-none focus:border-cc-green"
        placeholder="chess.com username"
        aria-label="chess.com username"
        value={username}
        onChange={e => handleUsernameChange(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') handleFetch() }}
        spellCheck={false}
      />
      {loading ? (
        <span className="text-white/72 text-xs">Loading game from chess.com…</span>
      ) : displayError ? (
        <span ref={errorRef} className="text-cc-red text-xs max-md:scroll-mb-[calc(57px+env(safe-area-inset-bottom))]">{displayError}</span>
      ) : note && (
        <span className="text-white/72 text-xs">{note}</span>
      )}

      {/* ── Manual PGN fallback ── */}
      {showManual && <PgnInput onLoad={pgn => load(pgn)} error={null} />}
    </div>
  )
}
