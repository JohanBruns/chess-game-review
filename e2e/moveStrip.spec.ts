import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

// The strip under the board is phones only; a phone held sideways gets the desktop sidebar.
test.skip(({ isMobile }) => !isMobile, 'phone layout')

const pgn = readFileSync('qa/games/opernpartie.pgn', 'utf8')

test('the move strip shows the current move after turning the phone upright', async ({ page }) => {
  await page.goto(`/?pgn=${encodeURIComponent(pgn)}`)
  await page.getByRole('button', { name: 'Start Review' }).click({ timeout: 45_000 })
  const upright = page.viewportSize()!
  const lastMove = page.locator('button[data-ply="33"]')
  await expect(lastMove).toBeVisible()

  await page.setViewportSize({ width: 852, height: 393 })
  await expect(lastMove).toBeHidden()
  await page.keyboard.press('End')
  await expect(page).toHaveURL(/move=33$/)

  await page.setViewportSize(upright)
  await expect(lastMove).toBeVisible()
  await expect.poll(async () => {
    const box = (await lastMove.boundingBox())!
    return Math.abs(box.x + box.width / 2 - upright.width / 2)
  }).toBeLessThan(5)
})
