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
