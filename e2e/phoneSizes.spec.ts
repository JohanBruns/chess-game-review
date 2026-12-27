import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

// Phones of other sizes than the iPhone 15 held upright.
test.skip(({ isMobile }) => !isMobile, 'phone layout')

const pgn = readFileSync('qa/games/opernpartie.pgn', 'utf8')

const openAt = (page: Page, move?: number) =>
  page.goto(`/?pgn=${encodeURIComponent(pgn)}${move ? `&move=${move}` : ''}`)

const boxOf = async (page: Page, selector: string) => (await page.locator(selector).boundingBox())!

test.describe('held sideways', () => {
  for (const [width, height] of [[568, 320], [667, 375], [734, 343], [852, 393]]) {
    test(`${width}x${height}: the whole board and the review fit side by side`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await openAt(page)
      await expect(page.getByRole('button', { name: 'Start Review' })).toBeVisible({ timeout: 45_000 })
      // The board stands next to the summary, so it must be rendered there.
      await expect(page.locator('[data-square="e4"]')).toBeVisible()
      await page.getByRole('button', { name: 'Start Review' }).click()

      const next = page.getByRole('button', { name: 'Next', exact: true }).first()
      await expect(next).toBeInViewport({ ratio: 1 })
      for (const corner of ['a8', 'h1']) {
        await expect(page.locator(`[data-square="${corner}"]`)).toBeInViewport({ ratio: 0.99 })
      }
      const h1 = await boxOf(page, '[data-square="h1"]')
      expect((await next.boundingBox())!.x).toBeGreaterThan(h1.x + h1.width)
    })

    test(`${width}x${height}: the retry shows its result and buttons`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await openAt(page, 17)
      // 9...b5, a mistake.
      await page.getByRole('button', { name: /^\W*b5$/ }).locator('..')
        .getByTitle('Try this move yourself').click({ timeout: 45_000 })
      const exit = page.getByRole('button', { name: 'Exit Retry' })
      await expect(exit).toBeInViewport({ ratio: 1 })

      await page.locator('[data-square="a7"]').click()
      await page.locator('[data-square="a6"]').click()
      await expect(page.getByText('You played a6.').filter({ visible: true })).toBeInViewport({ ratio: 1 })
      await expect(page.getByRole('button', { name: 'Try Again' })).toBeInViewport({ ratio: 1 })
      await exit.click() // not covered by the navigation
      await expect(exit).toBeHidden()
    })
  }
})

test.describe('held upright', () => {
  // The coach needs three lines for 4. Nf3, which misses a mate and hangs the queen.
  const longComment = '1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Nf3 Nxh5'

  const openReview = async (page: Page, width: number, height: number) => {
    await page.setViewportSize({ width, height })
    await page.goto(`/?pgn=${encodeURIComponent(longComment)}&move=7`)
    const next = page.getByRole('button', { name: 'Next', exact: true })
    await expect(next).toBeVisible({ timeout: 45_000 })
    return (await next.locator('../..').boundingBox())! // the bottom bar
  }

  for (const [width, height] of [[375, 667], [393, 659], [360, 640], [402, 682]]) {
    test(`${width}x${height}: the bottom bar covers neither the board nor the move strip`, async ({ page }) => {
      const bar = await openReview(page, width, height)
      const arrow = await boxOf(page, 'button[aria-label="Next Move"] >> visible=true')
      expect(arrow.y + arrow.height).toBeLessThanOrEqual(bar.y)
      const h1 = await boxOf(page, '[data-square="h1"]')
      expect(h1.y + h1.height).toBeLessThanOrEqual(bar.y)
    })
  }

  test('375x553: the whole board stays above the bottom bar', async ({ page }) => {
    const bar = await openReview(page, 375, 553)
    const h1 = await boxOf(page, '[data-square="h1"]')
    expect(h1.y + h1.height).toBeLessThanOrEqual(bar.y)
  })

  test('393x852: the board keeps the full width', async ({ page }) => {
    await openReview(page, 393, 852)
    const a1 = await boxOf(page, '[data-square="a1"]')
    const h1 = await boxOf(page, '[data-square="h1"]')
    expect(Math.round(h1.x + h1.width - a1.x)).toBe(393)
  })
})
