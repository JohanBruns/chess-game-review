/// <reference lib="dom" />
import { expect, test, type Page } from '@playwright/test'

// Black's king can only shuffle between a8 and a7, so the engine has no choice.
const pgn = '[SetUp "1"]\n[FEN "8/k7/8/8/8/8/8/1R3BK1 w - - 0 1"]\n\n1. Kh1 Ka8 *'

async function move(page: Page, from: string, to: string) {
  const a = (await page.locator(`[data-square="${from}"]`).boundingBox())!
  const b = (await page.locator(`[data-square="${to}"]`).boundingBox())!
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 })
  await page.mouse.up()
}

test('Practice ends in a draw when a position occurs for the third time', async ({ page, isMobile }) => {
  test.skip(isMobile, 'drags with the mouse')
  await page.route('https://api.chess.com/**', route => route.abort())
  await page.goto(`/?pgn=${encodeURIComponent(pgn)}&move=2`)
  await page.getByRole('button', { name: 'Practice', exact: true }).click({ timeout: 45_000 })

  const yourMove = page.getByText('Your move — drag a piece.')
  const draw = page.getByText('Draw — threefold repetition.')
  for (const [i, [from, to]] of [['h1', 'g1'], ['g1', 'h1'], ['h1', 'g1'], ['g1', 'h1']].entries()) {
    await expect(yourMove).toBeVisible()
    await expect(draw).toBeHidden()
    await move(page, from, to)
    await expect(page.getByText(`${2 * i + 2} moves`, { exact: true })).toBeVisible()
  }
  await expect(draw).toBeVisible()
})
