import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const pgn = readFileSync('qa/games/opernpartie.pgn', 'utf8')

const expectOpening = async (page: Page) => {
  const name = page.getByText('Philidor Defense').filter({ visible: true })
  await expect(name).toHaveCount(1)
  await name.click({ trial: true }) // can be scrolled into view and nothing covers it
  const overflow = await page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
  expect(overflow).toBeLessThanOrEqual(0)
}

test('the summary and the review name the opening', async ({ page }) => {
  await page.goto(`/?pgn=${encodeURIComponent(pgn)}`)
  const start = page.getByRole('button', { name: 'Start Review' })
  await expect(start).toBeVisible({ timeout: 45_000 })
  await expectOpening(page)

  await start.click()
  await expect(page.getByRole('button', { name: 'Next', exact: true }).filter({ visible: true })).toBeVisible()
  await expectOpening(page)
})
