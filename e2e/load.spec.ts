import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const mate = readFileSync('qa/games/kurz-matt.pgn', 'utf8')
const draw = readFileSync('qa/games/sonderzuege-remis.pgn', 'utf8')

// Nothing here may depend on the real chess.com; tests that need an answer add their own route.
test.beforeEach(async ({ page }) => {
  await page.route('https://api.chess.com/**', route => route.abort())
})

async function pastePgn(page: Page, text: string) {
  const field = page.getByPlaceholder('Paste PGN or chess.com game link…')
  if (!await field.isVisible()) await page.getByRole('button', { name: 'PGN', exact: true }).click()
  await field.fill(text)
  await page.getByRole('button', { name: 'Load', exact: true }).click()
}

// Answers the archives of `player` with one won game against `opponent`, shaped like chess.com's.
// `hold` keeps the answer back until it resolves.
async function mockArchive(page: Page, player: string, opponent: string, id: string, hold?: Promise<void>) {
  const url = `https://www.chess.com/game/live/${id}`
  const game = {
    url,
    pgn: `[White "${player}"]\n[Black "${opponent}"]\n[Result "1-0"]\n[Link "${url}"]\n\n1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0`,
    time_class: 'blitz',
    white: { username: player, result: 'win', rating: 3300 },
    black: { username: opponent, result: 'checkmated', rating: 3000 },
    end_time: 1_798_000_000,
  }
  await page.route(new RegExp(`api\\.chess\\.com/pub/player/${player}/games/`, 'i'), async route => {
    await hold
    const thisMonth = route.request().url().endsWith(`/${String(new Date().getMonth() + 1).padStart(2, '0')}`)
    await route.fulfill({ json: { games: thisMonth ? [game] : [] } })
  })
}

const startReview = (page: Page) => page.getByRole('button', { name: 'Start Review' })

test('input that is no game gets a readable message', async ({ page }) => {
  await page.goto('/?game=abc')
  await expect(page.getByText('This is not a PGN or a chess.com game link.')).toBeVisible()

  await pastePgn(page, 'https://lichess.org/abcdefgh')
  await expect(page.getByText('This link does not lead to a chess.com game.')).toBeVisible()
  await expect(page.getByText('This is not a PGN')).toBeHidden()

  // ...and the message goes once a game loads.
  await pastePgn(page, mate)
  await expect(page.getByText('This link does not')).toBeHidden()
})

test('invalid input keeps the loaded game and its analysis', async ({ page }) => {
  await page.goto(`/?pgn=${encodeURIComponent(mate)}`)
  await expect(startReview(page)).toBeVisible({ timeout: 45_000 })
  await page.getByRole('button', { name: 'Load another game' }).click()
  await pastePgn(page, 'hello')
  await expect(page.getByText('This is not a PGN')).toBeVisible()

  await expect(page.getByRole('button', { name: 'Analyze Game' })).toBeHidden()
  await page.getByRole('button', { name: 'Back to Game Review' }).click()
  await expect(startReview(page)).toBeVisible()
})

test('a failed game list says why', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('chess.com username').fill('nobody')
  for (const button of ['Recent Games ▾', 'Analyze last game']) {
    await page.getByRole('button', { name: button }).click()
    await expect(page.getByText('Could not reach chess.com.')).toBeVisible()
  }

  await page.route('https://api.chess.com/**', route => route.fulfill({ status: 404, json: { code: 0 } }))
  for (const button of ['Recent Games ▾', 'Analyze last game']) {
    await page.getByRole('button', { name: button }).click()
    await expect(page.getByText('chess.com has no player named “nobody”.')).toBeVisible()
  }
})

test.describe('the game list belongs to the name in the field', () => {
  const nameField = (page: Page) => page.getByLabel('chess.com username')
  const entries = (page: Page) => page.getByRole('button', { name: /^vs\. / })

  test('with a space after the name', async ({ page }) => {
    await mockArchive(page, 'Hikaru', 'OppOne', '111111111')
    await page.goto('/')
    await nameField(page).fill('hikaru ')
    await nameField(page).press('Enter')
    await expect(entries(page)).toHaveText(/vs\. OppOne\(3000\)\s*W/)
  })

  test('after typing another name', async ({ page }) => {
    await mockArchive(page, 'Hikaru', 'OppOne', '111111111')
    await page.goto('/')
    await nameField(page).fill('hikaru')
    await nameField(page).press('Enter')
    await expect(entries(page)).toHaveCount(1)
    await nameField(page).fill('zelda')
    await expect(entries(page)).toHaveCount(0)
  })

  test('when a slow answer for the previous name comes last', async ({ page }) => {
    let release = () => {}
    await mockArchive(page, 'Hikaru', 'OppOne', '111111111', new Promise<void>(resolve => { release = resolve }))
    await mockArchive(page, 'Zelda', 'Ganon', '222222222')
    await page.goto('/')
    await nameField(page).fill('hikaru')
    await nameField(page).press('Enter')
    await nameField(page).fill('zelda')
    await nameField(page).press('Enter')
    await expect(entries(page)).toContainText('vs. Ganon')
    release()
    // Nothing to wait for: the late answer must not show.
    await page.waitForTimeout(500)
    await expect(entries(page)).toContainText('vs. Ganon')
  })
})

test('"Analyze last game" does not replace a game loaded while it was looking', async ({ page }) => {
  let release = () => {}
  await mockArchive(page, 'Hikaru', 'OppOne', '111111111', new Promise<void>(resolve => { release = resolve }))
  await page.goto('/')
  await page.getByLabel('chess.com username').fill('hikaru')
  await page.getByRole('button', { name: 'Analyze last game' }).click()
  await pastePgn(page, mate)
  await expect(startReview(page)).toBeVisible({ timeout: 45_000 })
  release()
  // Nothing to wait for: the late game must not show.
  await page.waitForTimeout(500)
  await expect(startReview(page)).toBeVisible()
  await expect(page.getByText('OppOne')).toHaveCount(0)
})

test('"Analyze last game" names the game, also when its analysis is cached', async ({ page }) => {
  await mockArchive(page, 'Hikaru', 'OppOne', '111111111')
  await page.goto('/')
  await page.getByLabel('chess.com username').fill('hikaru')
  const note = page.getByText(/^Loaded vs\. OppOne, .+chess\.com can take a few minutes to list it\.$/)
  // The second round takes the analysis from the cache, so the summary is there at once.
  for (let round = 0; round < 2; round++) {
    await page.getByRole('button', { name: 'Analyze last game' }).click()
    await expect(startReview(page)).toBeVisible({ timeout: 45_000 })
    await expect(note).toBeVisible()
    await page.getByRole('button', { name: 'Load another game' }).click()
  }

  // Another game doesn't keep it.
  await pastePgn(page, mate)
  await expect(startReview(page)).toBeVisible({ timeout: 45_000 })
  await expect(note).toHaveCount(0)
})

test.describe('a reload brings back the pasted game', () => {
  test('at the same move', async ({ page }) => {
    await page.goto('/')
    await pastePgn(page, mate)
    await startReview(page).click({ timeout: 45_000 })
    await expect(page).toHaveURL(/[?&]move=1\b/)
    await page.keyboard.press('ArrowRight')
    await expect(page).toHaveURL(/[?&]move=2\b/)
    await page.reload()
    await expect(page.getByRole('button', { name: 'Next', exact: true }).first()).toBeVisible({ timeout: 45_000 })
    await expect(page).toHaveURL(/[?&]move=2\b/)
    await page.getByRole('button', { name: 'Back to summary' }).first().click()
    await expect(page.getByText('Anna', { exact: true }).last()).toBeVisible()
  })

  test('when its PGN is too long for the address', async ({ page }) => {
    await page.goto('/')
    await pastePgn(page, mate.replace('1. e4', `1. e4 {${'long comment '.repeat(2000)}}`))
    await expect(startReview(page)).toBeVisible({ timeout: 45_000 })
    expect(page.url().length).toBeLessThan(8200)
    await page.reload()
    await expect(startReview(page)).toBeVisible({ timeout: 45_000 })
    await expect(page.getByText('Anna', { exact: true }).last()).toBeVisible()
  })

  test('and not the one before it, also after going back', async ({ page }) => {
    await page.goto(`/?pgn=${encodeURIComponent(draw)}`)
    await expect(startReview(page)).toBeVisible({ timeout: 45_000 })
    await page.getByRole('button', { name: 'Load another game' }).click()
    await pastePgn(page, mate)
    await expect(startReview(page)).toBeVisible({ timeout: 45_000 })
    for (const step of ['reload', 'back and reload']) {
      if (step !== 'reload') await page.goBack()
      await page.reload()
      await expect(startReview(page)).toBeVisible({ timeout: 45_000 })
      await expect(page.getByText('Anna', { exact: true }).last()).toBeVisible()
      await expect(page.getByText('Clara', { exact: true })).toHaveCount(0)
    }
  })
})

test('a game that starts with Black to move is reviewed for the right side', async ({ page }) => {
  await page.goto(`/?pgn=${encodeURIComponent(
    '[White "Anna"]\n[Black "Ben"]\n[SetUp "1"]\n' +
    '[FEN "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2"]\n\n' +
    '2... Qh4 3. Nxh4 a6 4. Nf3 a5 5. Nxe5 a4 *')}`)
  await expect(startReview(page)).toBeVisible({ timeout: 45_000 })
  // The tally row: White's count, then Black's.
  await expect(page.getByText('Blunder', { exact: true }).locator('..')).toHaveText(/^Blunder0[1-9]$/)
  await startReview(page).click()
  await expect(page.getByText(/^2(\.|…)$/).filter({ visible: true })).toBeVisible()
  await expect(page.getByText(/^1\.$/).filter({ visible: true })).toHaveCount(0)
})

test('the ways back from the review lead to the summary, also for the second game', async ({ page, isMobile }) => {
  await page.goto(`/?pgn=${encodeURIComponent(draw)}`)
  await expect(startReview(page)).toBeVisible({ timeout: 45_000 })
  await page.getByRole('button', { name: 'Load another game' }).click()
  await pastePgn(page, mate)

  const ways = [
    () => page.getByRole('button', { name: 'Back to summary' }).filter({ visible: true }).click(),
    () => page.goBack(),
    async () => {
      await page.keyboard.press('End')
      await page.getByRole('button', { name: isMobile ? 'Finish' : 'Summary', exact: true }).click()
    },
  ]
  for (const goBack of ways) {
    await startReview(page).click({ timeout: 45_000 })
    await expect(page).toHaveURL(/[?&]move=1\b/)
    await goBack()
    await expect(startReview(page)).toBeVisible()
    await expect(page.getByText('Anna', { exact: true }).last()).toBeVisible()
  }

  // Forward to the review, a reload there, and back once more.
  await page.goForward()
  await expect(startReview(page)).toBeHidden()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Back to summary' }).filter({ visible: true })).toBeVisible({ timeout: 45_000 })
  await page.goBack()
  await expect(startReview(page)).toBeVisible()
  await expect(page.getByText('Anna', { exact: true }).last()).toBeVisible()
})

test('a shared text without a game ends the Explain line on the board', async ({ page, isMobile }) => {
  await page.goto(`/?pgn=${encodeURIComponent(mate)}`)
  await startReview(page).click({ timeout: 45_000 })
  await expect(page).toHaveURL(/[?&]move=1\b/)
  await page.getByRole('button', { name: isMobile ? 'Show' : 'Explain', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Got it!' }).filter({ visible: true }).first()).toBeVisible()

  // What public/sw.js leaves behind for a text from the share sheet; the app looks on its return.
  await page.evaluate(async () => {
    const cache = await caches.open('share-push-pending')
    await cache.put('/share-push-pending', new Response(JSON.stringify({ text: 'hello', savedAt: Date.now() })))
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(page.getByText('This is not a PGN')).toBeVisible()

  // The arrow keys move through the game again, not through the engine line. Pressed again if need
  // be: a key within milliseconds of the message still meets the previous key handler.
  await expect(async () => {
    await page.keyboard.press('ArrowRight')
    await expect(page).toHaveURL(/[?&]move=[2-7]\b/, { timeout: 1000 })
  }).toPass({ timeout: 10_000 })
})

test('the move of a link that did not load is not used for the next game', async ({ page }) => {
  for (const [link, message] of [
    ['pgn=kaputt', 'This is not a PGN'],
    ['game=123456789', 'Could not load this chess.com game.'],
  ]) {
    await page.goto(`/?${link}&move=5`)
    await expect(page.getByText(message)).toBeVisible()
    await pastePgn(page, mate)
    await expect(startReview(page)).toBeVisible({ timeout: 45_000 })
    await expect(page).not.toHaveURL(/[?&]move=/)
  }

  // A link that loads still opens at its move.
  await page.goto(`/?pgn=${encodeURIComponent(mate)}&move=5`)
  await expect(page.getByRole('button', { name: 'Back to summary' }).filter({ visible: true })).toBeVisible({ timeout: 45_000 })
  await expect(page).toHaveURL(/[?&]move=5\b/)
})

test('a running chess.com game is refused with a message', async ({ page }) => {
  await page.route('**/api/chesscom-game?*', route => route.fulfill({ status: 409, json: { error: 'game in progress' } }))
  await page.goto('/?game=123456789')
  await expect(page.getByText('This game is still being played.')).toBeVisible()
  await expect(startReview(page)).toBeHidden()

  // ...and the message goes once a game loads.
  await pastePgn(page, mate)
  await expect(page.getByText('This game is still being played.')).toBeHidden()
  await expect(startReview(page)).toBeVisible({ timeout: 45_000 })
})
