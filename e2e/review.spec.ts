/// <reference lib="dom" />
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

// The guided review's desktop sidebar (Explain, Practice, Play); phones have their own bar.
test.skip(({ isMobile }) => isMobile, 'desktop sidebar')

const openReview = async (page: Page, game: string, move: number) => {
  const pgn = readFileSync(`qa/games/${game}.pgn`, 'utf8')
  await page.goto(`/?pgn=${encodeURIComponent(pgn)}&move=${move}`)
  await expect(page.getByRole('button', { name: 'Explain' })).toBeVisible({ timeout: 45_000 })
}

test('clicking quickly through the Explain line keeps the engine and the review alive', async ({ page }) => {
  let finishedSearches = 0
  page.on('console', msg => { if (msg.text().includes('[SF] bestmove')) finishedSearches++ })
  await openReview(page, 'sonderzuege-remis', 3)

  await page.getByRole('button', { name: 'Explain' }).click()
  const nextInLine = page.getByRole('button', { name: 'Next move in line' })
  for (let i = 0; i < 3; i++) await nextInLine.click({ delay: 50 })

  // The replaced search ends, then the one for the position on the board.
  await expect.poll(() => finishedSearches, { timeout: 15_000 }).toBeGreaterThanOrEqual(2)
  await page.getByRole('button', { name: 'Got it!' }).click()
  await expect(page.getByRole('button', { name: 'Explain' })).toBeVisible()
  await expect(page).toHaveURL(/move=3$/)
})

test('Practice right after Explain: the engine answers', async ({ page }) => {
  await openReview(page, 'sonderzuege-remis', 3)
  // Deep: Explain's search is still running when the practice move is played.
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('combobox').filter({ hasText: 'Deep' }).selectOption('Deep')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Explain' }).click()
  await page.getByRole('button', { name: 'Practice' }).click()
  await page.locator('[data-square="f6"]').click()
  await page.locator('[data-square="d5"]').click()

  await expect(page.getByText('2 moves')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText(/^Your move/)).toBeVisible()
})

test('a crashed engine is replaced: Explain works again after a new analysis', async ({ page }) => {
  // The interactive engine is the only worker that searches three lines.
  await page.addInitScript(() => {
    const post = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (this: Worker, message: unknown) {
      if (String(message).includes('MultiPV value 3')) Object.assign(window, { interactiveEngine: this })
      post.call(this, message)
    }
  })
  await openReview(page, 'sonderzuege-remis', 3)
  await page.evaluate(() => {
    const engine = (window as unknown as { interactiveEngine: Worker }).interactiveEngine
    engine.terminate()
    engine.dispatchEvent(new ErrorEvent('error', { message: 'unreachable' }))
  })
  await expect(page.getByText('Engine error: unreachable')).toBeVisible()

  await page.getByRole('button', { name: 'Analyze Game' }).click()
  await page.getByRole('button', { name: 'Start Review' }).click({ timeout: 45_000 })
  const search = page.waitForEvent('console', { predicate: m => m.text().includes('[SF] bestmove'), timeout: 10_000 })
  await page.getByRole('button', { name: 'Explain' }).click()
  await search
})

const playButton = (page: Page) => page.getByRole('button', { name: 'Autoplay', exact: true })
const pauseButton = (page: Page) => page.getByRole('button', { name: 'Pause autoplay' })

test('autoplay stops at the end of the game and stays off', async ({ page }) => {
  await openReview(page, 'kurz-matt', 5)
  await playButton(page).click()
  await expect(page).toHaveURL(/move=7$/)
  await expect(playButton(page)).toBeVisible()

  await page.keyboard.press('Home')
  await expect(page).not.toHaveURL(/move=/)
  await page.waitForTimeout(2500) // longer than one autoplay step
  await expect(page).not.toHaveURL(/move=/)
})

test('the Play button only counts for the running game, not as a setting', async ({ page }) => {
  await openReview(page, 'kurz-matt', 1)
  await playButton(page).click()
  await expect(pauseButton(page)).toBeVisible()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('gr.settings') ?? '{}').autoplay)
  expect(saved).toBe(false)

  await page.reload()
  await expect(playButton(page)).toBeVisible({ timeout: 45_000 })
})

test('the Autoplay setting starts every review, also after the button paused one', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('gr.settings', JSON.stringify({ autoplay: true })))
  await openReview(page, 'kurz-matt', 1)
  await expect(page).toHaveURL(/move=2$/)
  await pauseButton(page).click()
  await expect(playButton(page)).toBeVisible()

  await page.getByRole('button', { name: 'Back to summary' }).click()
  await page.getByRole('button', { name: 'Start Review' }).click()
  await expect(pauseButton(page)).toBeVisible()
  await expect(page).toHaveURL(/move=2$/)
})

test('engine lines keep coming after leaving Practice before the engine answered', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('gr.settings', JSON.stringify({ showEngineLines: true })))
  await openReview(page, 'sonderzuege-remis', 3)

  await page.getByRole('button', { name: 'Practice' }).click()
  await page.locator('[data-square="f6"]').click()
  await page.locator('[data-square="d5"]').click()
  // Out, in and out again within the engine's 0.5 s of thinking.
  await page.evaluate(async () => {
    for (const label of ['Exit Practice', 'Practice', 'Exit Practice']) {
      const button = [...document.querySelectorAll('button')].find(b => b.textContent?.trim() === label)
      button!.click()
      await new Promise(resolve => setTimeout(resolve, 50))
    }
  })
  await page.waitForTimeout(1500) // let searches that are still running end

  // The lines show in the Analysis view. The whole-game analysis stores at most two per position,
  // so the third needs a search of its own.
  await page.getByRole('button', { name: 'Back to summary' }).click()
  await page.getByRole('button', { name: 'Load another game' }).click()
  const lines = page.locator('.font-mono > .cursor-default')
  await expect(lines).toHaveCount(3, { timeout: 10_000 })
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/move=4$/)
  await expect(lines).toHaveCount(3, { timeout: 10_000 })
})

test('engine lines come back after another search replaced theirs', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('gr.settings', JSON.stringify({ showEngineLines: true }))
    // Let the search for the lines use its full 3 s, so that it is still running when replaced.
    const post = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (message: unknown) {
      post.call(this, typeof message === 'string'
        ? message.replace('go depth 15 movetime 3000 searchmoves', 'go depth 99 movetime 3000 searchmoves')
        : message)
    }
  })
  await openReview(page, 'sonderzuege-remis', 3)
  const openAnalysis = async () => {
    await page.getByRole('button', { name: 'Back to summary' }).click()
    await page.getByRole('button', { name: 'Load another game' }).click()
  }
  const lines = page.locator('.font-mono > .cursor-default')
  await openAnalysis()
  await expect(lines).toHaveCount(3, { timeout: 10_000 })

  // The search for move 2 starts, and Explain replaces it.
  await page.keyboard.press('ArrowLeft')
  await expect(page).toHaveURL(/move=2$/)
  await page.getByRole('button', { name: 'Back to Game Review' }).click()
  await page.getByRole('button', { name: 'Start Review' }).click()
  await expect(page).toHaveURL(/move=1$/)
  await page.getByRole('button', { name: 'Explain' }).click()
  await page.getByRole('button', { name: 'Got it!' }).click()

  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/move=2$/)
  await openAnalysis()
  await expect(lines).toHaveCount(3, { timeout: 10_000 })
})

test('autoplay waits while a move is retried', async ({ page }) => {
  await openReview(page, 'kurz-matt', 1)
  await playButton(page).click()
  await page.getByTitle('Try this move yourself').last().click() // the mating move
  await expect(page).toHaveURL(/move=6$/)
  const exitRetry = page.getByRole('button', { name: /exit retry/i }).first()
  await expect(exitRetry).toBeVisible()

  await page.waitForTimeout(2500) // longer than one autoplay step
  await expect(page).toHaveURL(/move=6$/)
  await expect(exitRetry).toBeVisible()
})

test('Play is disabled at the last move, like Next', async ({ page }) => {
  await openReview(page, 'kurz-matt', 6)
  await expect(playButton(page)).toBeEnabled()
  await page.keyboard.press('End')
  await expect(page).toHaveURL(/move=7$/)
  await expect(playButton(page)).toBeDisabled()
})

for (const { mode, open, close, move, retried } of [
  { mode: 'Explain', open: 'Explain', close: 'Got it!', move: 17, retried: 'b5' }, // 9...b5
  { mode: 'Best', open: 'Best move', close: 'Resume', move: 11, retried: 'f6' }, // 6...Nf6
]) {
  test(`${mode} ends when a retry starts and stays disabled meanwhile`, async ({ page }) => {
    await openReview(page, 'opernpartie', move)
    await page.getByRole('button', { name: open }).click()
    await expect(page.getByRole('button', { name: close })).toBeVisible()

    // The ⚡ next to the following move: same position, so the ply doesn't change.
    await page.getByRole('button', { name: new RegExp(`^\\W*${retried}$`) }).locator('..')
      .getByTitle('Try this move yourself').click()
    await expect(page.getByRole('button', { name: 'Exit Retry' })).toBeVisible()
    await expect(page.getByRole('button', { name: close })).toBeHidden()
    await expect(page.getByRole('button', { name: open })).toBeDisabled()

    await page.getByRole('button', { name: 'Exit Retry' }).click()
    await expect(page.getByRole('button', { name: open })).toBeEnabled()
  })
}
