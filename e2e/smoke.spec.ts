import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

const pgn = readFileSync('qa/games/kurz-matt.pgn', 'utf8')

test('a ?pgn= link is analyzed and opens the guided review', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))

  await page.goto(`/?pgn=${encodeURIComponent(pgn)}`)
  const start = page.getByRole('button', { name: 'Start Review' })
  await expect(start).toBeVisible({ timeout: 45_000 })
  await start.click()
  await expect(page.getByRole('button', { name: 'Next', exact: true }).first()).toBeVisible()

  expect(errors).toEqual([])
})
