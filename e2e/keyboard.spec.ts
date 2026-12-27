/// <reference lib="dom" />
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

test.skip(({ isMobile }) => isMobile, 'keyboard')

const pgn = readFileSync('qa/games/opernpartie.pgn', 'utf8')

async function openReview(page: Page) {
  await page.route('https://api.chess.com/**', route => route.abort())
  await page.goto(`/?pgn=${encodeURIComponent(pgn)}&move=6`)
  await expect(page.getByRole('button', { name: 'Explain' })).toBeVisible({ timeout: 45_000 })
}

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true })
const isFlipped = (page: Page) => page.evaluate(() => {
  const top = (square: string) => document.querySelector(`[data-square="${square}"]`)!.getBoundingClientRect().top
  return top('a1') < top('a8')
})

for (const { label, title } of [
  { label: 'Settings', title: 'Settings' },
  { label: 'Board and Pieces', title: 'Board & Pieces' },
]) {
  test(`${title}: the dialog keeps the keyboard and returns the focus`, async ({ page }) => {
    await openReview(page)
    for (const close of ['Escape', '✕', 'outside']) {
      await button(page, label).click()
      await expect(heading(page, title)).toBeVisible()

      for (const key of ['ArrowRight', 'End', 'f', 'Enter']) await page.keyboard.press(key)
      await expect(page).toHaveURL(/move=6$/)
      expect(await isFlipped(page)).toBe(false)

      for (const key of ['Tab', 'Shift+Tab', 'Shift+Tab', 'Tab', 'Tab']) {
        await page.keyboard.press(key)
        expect(await heading(page, title).evaluate(h =>
          h.parentElement!.parentElement!.contains(document.activeElement))).toBe(true)
      }

      if (close === 'Escape') await page.keyboard.press('Escape')
      else if (close === '✕') await page.getByTitle('Close (Esc)').click()
      else await page.mouse.click(5, 5)
      await expect(heading(page, title)).toBeHidden()
      await expect(button(page, label)).toBeFocused()
    }
  })
}
