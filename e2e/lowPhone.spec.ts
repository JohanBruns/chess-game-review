import { expect, test, type Locator, type Page } from '@playwright/test'

test.skip(({ isMobile }) => !isMobile, 'phone layout')
test.use({ viewport: { width: 375, height: 667 } })

const expectAboveFooter = async (page: Page, element: Locator) => {
  const footer = page.getByRole('button', { name: 'Next Move' }).filter({ visible: true }).locator('../../..')
  await expect.poll(async () => {
    const box = (await element.boundingBox())!
    return (await footer.boundingBox())!.y - (box.y + box.height)
  }).toBeGreaterThanOrEqual(0)
}

test('"PGN" brings its text field and "Load" above the bottom bar', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'PGN', exact: true }).click()
  await expect(page.getByPlaceholder(/Paste PGN/)).toBeFocused()
  await expectAboveFooter(page, page.getByRole('button', { name: 'Load', exact: true }))
})

test('an error while loading shows above the bottom bar', async ({ page }) => {
  await page.route('https://api.chess.com/**', route => route.fulfill({ status: 404, body: '{}' }))
  await page.goto('/')
  await page.getByLabel('chess.com username').fill('nobody')
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.getByRole('button', { name: /Recent Games/ }).dispatchEvent('click')
  await expectAboveFooter(page, page.locator('span.text-cc-red'))
})

test('the puzzle buttons stay above the bottom bar', async ({ page }) => {
  // White misses the mate on f7: one puzzle.
  await page.goto(`/?pgn=${encodeURIComponent('1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. d3 Nxh5')}`)
  await page.getByRole('button', { name: /^Puzzles \(/ }).click({ timeout: 45_000 })
  await expectAboveFooter(page, page.getByRole('button', { name: 'Show solution' }))
  await page.locator('[data-square="d2"]').click()
  await page.locator('[data-square="d3"]').click()
  await expectAboveFooter(page, page.getByRole('button', { name: 'Try again' }))
})
