import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

// Real touches need Chromium's debugging protocol: a phone in the desktop project's browser.
test.skip(({ browserName }) => browserName !== 'chromium', 'needs CDP')
// The full browser: the headless shell has no swipe-back gesture.
test.use({ channel: 'chromium', viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true })

test('a long swipe to the right steps back one move and stays in the game', async ({ page }) => {
  const pgn = readFileSync('qa/games/opernpartie.pgn', 'utf8')
  await page.goto('/#start') // a page the browser could go back to
  await page.goto(`/?pgn=${encodeURIComponent(pgn)}&move=9`)
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeVisible({ timeout: 45_000 })
  const touch = await page.context().newCDPSession(page)
  const box = (await page.locator('[data-square="b4"]').boundingBox())! // empty
  const y = box.y + box.height / 2
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 80, y }] })
  for (let i = 1; i <= 12; i++) {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 80 + i * 24, y }] })
  }
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.waitForTimeout(1500) // the browser's own gesture ends with a delay
  await expect(page).toHaveURL(/move=8$/)
})
