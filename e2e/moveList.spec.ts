import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

test.skip(({ isMobile }) => !isMobile, 'turning a phone or tablet')

const pgn = readFileSync('qa/games/opernpartie.pgn', 'utf8')

for (const { device, before, after } of [
  { device: 'phone', before: { width: 393, height: 852 }, after: { width: 852, height: 393 } },
  { device: 'tablet', before: { width: 768, height: 1024 }, after: { width: 1024, height: 600 } },
]) {
  test(`the move list shows the current move after turning a ${device} sideways`, async ({ page }) => {
    await page.setViewportSize(before)
    await page.goto(`/?pgn=${encodeURIComponent(pgn)}&move=32`)
    await expect(page.getByRole('button', { name: 'Next', exact: true }).filter({ visible: true }))
      .toBeVisible({ timeout: 45_000 })
    await page.setViewportSize(after)
    // The desktop list, not the phone's move strip (its buttons carry data-ply).
    const currentMove = page.locator('button:not([data-ply])').filter({ hasText: /^\W*xb8$/ }).filter({ visible: true })
    await expect(currentMove).toBeInViewport({ ratio: 0.9 })
  })
}
