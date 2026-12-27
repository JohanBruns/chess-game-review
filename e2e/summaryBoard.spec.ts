import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

// Below 768px the summary hides the board; the position still changes meanwhile.
const pgn = readFileSync('qa/games/opernpartie.pgn', 'utf8')

const startReview = (page: Page) => page.getByRole('button', { name: 'Start Review' })

async function openSummary(page: Page, game = pgn) {
  await page.goto(`/?pgn=${encodeURIComponent(game)}`)
  await expect(startReview(page)).toBeVisible({ timeout: 45_000 })
  await expect(page.locator('[data-square="e4"]')).toBeHidden()
}

async function expectBoardInReview(page: Page) {
  await page.waitForTimeout(500) // longer than the board's move animation
  await startReview(page).click()
  await expect(page.getByRole('button', { name: 'Next', exact: true }).first()).toBeVisible()
  await expect(page.locator('[data-square="e4"]')).toBeVisible()
  await expect(page.getByText('The board hit a rendering glitch.')).toBeHidden()
}

test.describe('phone', () => {
  test.skip(({ isMobile }) => !isMobile, 'phone layout')

  test('the board survives a tap on the graph of the summary', async ({ page }) => {
    await openSummary(page)
    await page.locator('.recharts-surface').first().click()
    await expect(page).toHaveURL(/move=\d+$/)
    await expectBoardInReview(page)
  })

  for (const mode of ['Best', 'Show']) {
    test(`the board survives going back to the summary from ${mode}`, async ({ page }) => {
      await openSummary(page)
      await startReview(page).click()
      // On to the first move where the engine wanted another one.
      const best = page.getByRole('button', { name: 'Best', exact: true })
      await expect(async () => {
        if (await best.isDisabled()) await page.getByRole('button', { name: 'Next', exact: true }).click()
        await expect(best).toBeEnabled({ timeout: 300 })
      }).toPass({ timeout: 20_000 })
      const action = page.getByRole('button', { name: mode, exact: true })
      await action.click()
      await expect(action).toHaveAttribute('aria-pressed', 'true')
      await page.waitForTimeout(500)
      await page.getByRole('button', { name: 'Back to summary' }).click()
      await expectBoardInReview(page)
    })
  }

  test('the board survives leaving the puzzles', async ({ page }) => {
    // White misses the mate on f7: one puzzle.
    await openSummary(page, '1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. d3 Nxh5')
    await page.getByRole('button', { name: /^Puzzles \(/ }).click()
    await expect(page.locator('[data-square="e4"]')).toBeVisible()
    await page.waitForTimeout(500)
    await page.getByRole('button', { name: 'Exit puzzles' }).click()
    await expectBoardInReview(page)
  })
})

test.describe('narrow desktop window', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop')

  test('the board survives the arrow keys in the summary and comes back with the width', async ({ page }) => {
    await page.setViewportSize({ width: 760, height: 900 })
    await openSummary(page)
    await page.keyboard.press('ArrowRight')
    await expect(page).toHaveURL(/move=1$/)
    await page.waitForTimeout(500)

    await page.setViewportSize({ width: 1000, height: 900 })
    await expect(page.locator('[data-square="e4"] [data-piece="wP"]')).toBeVisible()
    await page.setViewportSize({ width: 760, height: 900 })
    await expectBoardInReview(page)
  })
})
