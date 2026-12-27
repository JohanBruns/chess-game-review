import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

test.skip(({ isMobile }) => isMobile, 'desktop toolbar')

// White misses Qxf7#, so the best move is certain.
const start = '1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4.'

async function openReview(page: Page, lastMove: string) {
  await page.route('https://api.chess.com/**', route => route.abort())
  await page.goto(`/?pgn=${encodeURIComponent(`${start} ${lastMove}`)}&move=7`)
  await expect(page.getByRole('button', { name: 'Practice', exact: true })).toBeVisible({ timeout: 45_000 })
}

async function exportImage(page: Page) {
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export board image' }).click()
  return readFileSync(await (await download).path()).toString('base64')
}

test('the exported image shows the position on the board', async ({ page }) => {
  await openReview(page, 'Qxf7#')
  const mate = await exportImage(page)
  await openReview(page, 'd3')
  const played = await exportImage(page)
  expect(played === mate).toBe(false)

  const queenOnF7 = page.locator('[data-square="f7"] [data-piece="wQ"]')
  for (const [open, close] of [['Best move', 'Resume'], ['Explain', 'Got it!']]) {
    await page.getByRole('button', { name: open }).click()
    await expect(queenOnF7).toBeVisible()
    expect(await exportImage(page) === mate, open).toBe(true)
    await page.getByRole('button', { name: close }).click()
    await expect(queenOnF7).toBeHidden()
  }

  await page.getByTitle('Try this move yourself').last().click()
  await page.locator('[data-square="h5"]').click()
  await page.locator('[data-square="f7"]').click()
  await expect(queenOnF7).toBeVisible()
  expect(await exportImage(page) === mate, 'Retry').toBe(true)
})
