/// <reference lib="dom" />
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

// Real touches need Chromium's debugging protocol: a phone in the desktop project's browser.
test.skip(({ browserName }) => browserName !== 'chromium', 'needs CDP')
// Too low for the whole review, so the page scrolls.
test.use({ viewport: { width: 375, height: 480 }, isMobile: true, hasTouch: true })

test('a vertical swipe scrolls the page from a piece too, but not from one that can be moved', async ({ page }) => {
  const pgn = readFileSync('qa/games/opernpartie.pgn', 'utf8')
  await page.goto(`/?pgn=${encodeURIComponent(pgn)}&move=18`)
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeVisible({ timeout: 45_000 })
  const touch = await page.context().newCDPSession(page)
  // A real finger: mouse and synthetic events ignore touch-action.
  const swipeUpFrom = async (square: string) => {
    await page.evaluate(() => window.scrollTo(0, 0))
    const box = (await page.locator(`[data-square="${square}"]`).boundingBox())!
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    for (let i = 1; i <= 10; i++) {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 10 }] })
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.waitForTimeout(300)
    return page.evaluate(() => window.scrollY)
  }

  expect(await swipeUpFrom('d5')).toBeGreaterThan(20) // empty
  expect(await swipeUpFrom('e4')).toBeGreaterThan(20) // a pawn

  await page.evaluate(() => window.scrollTo(0, 0))
  await page.getByRole('button', { name: 'Retry', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Exit retry', exact: true })).toBeVisible()
  await page.waitForTimeout(500) // the pawn glides back to b7 first
  expect(await swipeUpFrom('b7')).toBe(0) // Black's pawn, to be dragged
})
