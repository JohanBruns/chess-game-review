/// <reference lib="dom" />
import { expect, test, type Page } from '@playwright/test'

// White is mated in three; the good game is Black's.
const PGN = '[White "Loser"]\n[Black "Winner"]\n[Result "0-1"]\n\n1. f4 e5 2. g3 exf4 3. gxf4 Qh4# 0-1'

const openSummary = async (page: Page, username: string | null) => {
  await page.route('https://api.chess.com/**', route => route.abort())
  if (username) await page.addInitScript(name => localStorage.setItem('chess-username', name), username)
  await page.goto(`/?pgn=${encodeURIComponent(PGN)}`)
  await expect(page.getByRole('button', { name: 'Start Review' })).toBeVisible({ timeout: 45_000 })
}

const confetti = (page: Page) => page.locator('.animate-confetti-fall')

test('the summary does not praise the user for the opponent\'s game', async ({ page }) => {
  await openSummary(page, 'Loser')
  await expect(page.getByText("Let's review your game!")).toBeVisible()
  await expect(confetti(page)).toHaveCount(0)
})

test('the summary praises the user for their own game', async ({ page }) => {
  await openSummary(page, 'Winner')
  await expect(page.getByText(/^You .*Let's review!$/)).toBeVisible()
  await expect(confetti(page)).not.toHaveCount(0)
})

test('the summary names the side when the user is unknown', async ({ page }) => {
  await openSummary(page, null)
  await expect(page.getByText(/^Black .*Let's review!$/)).toBeVisible()
  await expect(confetti(page)).not.toHaveCount(0)
})
