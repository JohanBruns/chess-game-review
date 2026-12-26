import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const mate = readFileSync('qa/games/kurz-matt.pgn', 'utf8')

// Nothing here may depend on the real chess.com; tests that need an answer add their own route.
test.beforeEach(async ({ page }) => {
  await page.route('https://api.chess.com/**', route => route.abort())
})

async function pastePgn(page: Page, text: string) {
  const field = page.getByPlaceholder('Paste PGN or chess.com game link…')
  if (!await field.isVisible()) await page.getByRole('button', { name: 'PGN', exact: true }).click()
  await field.fill(text)
  await page.getByRole('button', { name: 'Load', exact: true }).click()
}

const startReview = (page: Page) => page.getByRole('button', { name: 'Start Review' })

test('input that is no game gets a readable message', async ({ page }) => {
  await page.goto('/?game=abc')
  await expect(page.getByText('This is not a PGN or a chess.com game link.')).toBeVisible()

  await pastePgn(page, 'https://lichess.org/abcdefgh')
  await expect(page.getByText('This link does not lead to a chess.com game.')).toBeVisible()
  await expect(page.getByText('This is not a PGN')).toBeHidden()

  // ...and the message goes once a game loads.
  await pastePgn(page, mate)
  await expect(page.getByText('This link does not')).toBeHidden()
})

test('invalid input keeps the loaded game and its analysis', async ({ page }) => {
  await page.goto(`/?pgn=${encodeURIComponent(mate)}`)
  await expect(startReview(page)).toBeVisible({ timeout: 45_000 })
  await page.getByRole('button', { name: 'Load another game' }).click()
  await pastePgn(page, 'hello')
  await expect(page.getByText('This is not a PGN')).toBeVisible()

  await expect(page.getByRole('button', { name: 'Analyze Game' })).toBeHidden()
  await page.getByRole('button', { name: 'Back to Game Review' }).click()
  await expect(startReview(page)).toBeVisible()
})

test('a failed game list says why', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('chess.com username').fill('nobody')
  for (const button of ['Recent Games ▾', 'Analyze last game']) {
    await page.getByRole('button', { name: button }).click()
    await expect(page.getByText('Could not reach chess.com.')).toBeVisible()
  }

  await page.route('https://api.chess.com/**', route => route.fulfill({ status: 404, json: { code: 0 } }))
  for (const button of ['Recent Games ▾', 'Analyze last game']) {
    await page.getByRole('button', { name: button }).click()
    await expect(page.getByText('chess.com has no player named “nobody”.')).toBeVisible()
  }
})
