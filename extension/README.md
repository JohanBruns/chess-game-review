# Chess Analyzer — Browser Extension

Automatically loads chess.com games into the analysis tool.

## Requirement

None by default — the extension sends games to the hosted version of the app. If you're running your own local copy instead (see the main [README](../README.md#self-hosting-optional-for-your-own-independent-copy)), `npm run dev` must be running in the `game-review` folder (port 5173), and you'll need to point the extension at `http://localhost:5173`.

## Option A: Bookmarklet (no extension setup needed)

1. Create a new bookmark
2. Paste the contents of `bookmarklet.js` as the URL — everything from the line that starts with `javascript:` onward
3. Click the bookmark on a finished chess.com game → the app opens with that game

The bookmarklet only reads the game id from the address and opens the app with `?game=<id>`; the app then loads the game itself. It refuses to run while the game is still in progress.

## Option B: Chrome Extension (Manifest V3)

1. Open Chrome → `chrome://extensions`
2. Turn on "Developer mode" (top right)
3. "Load unpacked" → select this `extension/` folder
4. Open a game on chess.com → click the extension icon → "Partie analysieren"

### In-page buttons

The content script runs on all of chess.com (games played under `/play/online` switch to `/game/…` client-side, without a page load) and adds a muted-blue **"♞ Partie analysieren"** button in two places:

- **Game-over modal** — replaces the coach speech bubble (`.game-over-coach-speech-slot-component`). The bubble is only hidden once our button is in the slot, so if chess.com renames the class, their modal simply stays as it was.
- **Sidebar** — above the move navigation controls (`.game-buttons-container-component`), so finished/older games can be opened after the modal is closed.

No button is shown — and the popup refuses too — while the game is still being played (resign/draw/abort controls visible): engine analysis during a game breaks chess.com's fair-play rules. If those controls are not recognized, a button may show, but the click is refused as soon as chess.com's game data says the game is not over.

Clicking it does the same as the popup; the tab is opened by `background.js` (no popup-blocker issues after the async PGN fetch). App-URL and username are set in the popup and stored in `chrome.storage.sync`, shared with the in-page buttons.

After updating the extension: reload it in `chrome://extensions` **and** reload open chess.com tabs.

## PGN Extraction (in order)

1. **Unofficial callback endpoint** — `https://www.chess.com/callback/{live|daily}/game/{id}` — available the moment the game ends. It has no PGN field, so the PGN is rebuilt from `pgnHeaders`, the TCN-encoded `moveList` (decoded to coordinate moves like `e2e4`, which chess.js accepts) and `moveTimestamps` (→ `%clk` annotations). Unofficial; may break without notice.
2. **Official public API** — `https://api.chess.com/pub/player/{username}/games/{YYYY}/{MM}` — stable, but needs a username and can lag a few minutes behind a just-finished game.
3. **`__NEXT_DATA__` script** — last resort, in case chess.com serves the page via Next.js.

## Known Limitations

- URL length limit: ~8000 characters. Long games (from about 80 moves) are sent without their clock times, so the app shows no move times for them. Very long games (from about 350 moves) do not fit at all and are refused with a message; the exact limits depend on the game's header data.
- chess.com occasionally changes its internal page structure → strategy 1 can break temporarily as a result.
- Only works for finished games. A game still being played is refused, also when chess.com's answer does not clearly say that it is over.
