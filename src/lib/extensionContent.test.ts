import { describe, it, expect } from 'vitest'
// The extension has no build step or tests of its own; its content script runs here with stubs.
import contentScript from '../../extension/content.js?raw'

const FINISHED_PGN = '[Event "x"]\n[Result "1-0"]\n\n1. e4 e5 1-0'
const RUNNING_PGN = '[Event "x"]\n[Result "*"]\n\n1. e4 e5 *'

// What the popup gets for the game on screen. No resign/draw/abort control is in the page.
// `callback`: chess.com's callback answer (null: 404), `nextPgn`: the PGN in __NEXT_DATA__.
async function analysisUrl(callback: unknown, nextPgn: string, appUrl = 'https://app.test'): Promise<{ url?: string; error?: string }> {
  type Listener = (msg: unknown, sender: unknown, respond: (result: { url?: string; error?: string }) => void) => void
  let listener: Listener | undefined
  const stubs = {
    globalThis: {},
    location: { pathname: '/game/daily/123456', search: '' },
    document: {
      querySelector: () => null,
      getElementById: (id: string) => id === '__NEXT_DATA__'
        ? { textContent: JSON.stringify({ props: { pageProps: { game: { pgn: nextPgn } } } }) }
        : {},
    },
    MutationObserver: class { observe() {} },
    chrome: { runtime: { onMessage: { addListener: (l: Listener) => { listener = l } } } },
    fetch: async () => new Response(JSON.stringify(callback), { status: callback ? 200 : 404 }),
  }
  new Function(...Object.keys(stubs), contentScript)(...Object.values(stubs))
  return new Promise(resolve => {
    listener!({ type: 'GET_ANALYSIS_URL', settings: { appUrl } }, null, resolve)
  })
}

// Whether the game-over window at this address gets the button.
function modalButtonAt(pathname: string): boolean {
  let added = false
  const element = { append() {}, appendChild() {}, addEventListener() {} }
  const slot = { querySelector: () => null, appendChild: () => { added = true } }
  const stubs = {
    globalThis: {},
    location: { pathname, search: '' },
    document: {
      querySelector: (selector: string) => selector.startsWith('.game-over') ? slot : null,
      getElementById: () => ({}),
      createElement: () => ({ ...element }),
    },
    MutationObserver: class { observe() {} },
    chrome: { runtime: { onMessage: { addListener() {} } } },
  }
  new Function(...Object.keys(stubs), contentScript)(...Object.values(stubs))
  return added
}

describe('extension content script', () => {
  it('adds the button to the game-over window only at a game address', () => {
    expect(modalButtonAt('/game/123456')).toBe(true)
    expect(modalButtonAt('/play/computer')).toBe(false)
  })

  it.each([
    ['isFinished is false', { moveList: 'mC0K', isFinished: false, pgnHeaders: { Result: '*' } }],
    ['only the result says so', { moveList: 'mC0K', pgnHeaders: { Result: '*' } }],
    ['nothing says it is over', { moveList: 'mC0K' }],
    ['no move was played yet', { moveList: '', isFinished: false }],
  ])('refuses a running game without looking elsewhere: %s', async (_name, game) => {
    const result = await analysisUrl({ game }, FINISHED_PGN)
    expect(result.url).toBeUndefined()
    expect(result.error).toContain('Die Partie läuft noch')
  })

  it.each([
    ['isFinished is true', { moveList: 'mC0K', isFinished: true }],
    ['isFinished is missing, but there is a result', { moveList: 'mC0K', pgnHeaders: { Result: '1/2-1/2' } }],
  ])('opens a finished game: %s', async (_name, game) => {
    const result = await analysisUrl({ game }, '')
    expect(decodeURIComponent(result.url!)).toContain('1. e2e4 e7e5')
  })

  it('takes the PGN in the page only when it has a result', async () => {
    expect(decodeURIComponent((await analysisUrl(null, FINISHED_PGN)).url!)).toContain(FINISHED_PGN)
    expect((await analysisUrl(null, RUNNING_PGN)).url).not.toContain('pgn=')
  })

  it.each([
    ['chess-game-review-drab.vercel.app', 'https://chess-game-review-drab.vercel.app/?pgn='],
    ['localhost:5173/', 'http://localhost:5173/?pgn='],
    ['192.168.0.5:5173', 'http://192.168.0.5:5173/?pgn='],
    ['http://localhost:5173', 'http://localhost:5173/?pgn='],
  ])('completes an app address without http(s): %s', async (appUrl, start) => {
    const { url } = await analysisUrl({ game: { moveList: 'mC0K', isFinished: true } }, '', appUrl)
    expect(url!.startsWith(start)).toBe(true)
  })
})
