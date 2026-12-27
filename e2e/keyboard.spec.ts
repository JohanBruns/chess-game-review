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

// Real Tab presses: only those make it a button focused by keyboard.
async function tabTo(page: Page, name: string) {
  const target = button(page, name)
  for (let i = 0; i < 150; i++) {
    await page.keyboard.press('Tab')
    if (await target.evaluate(el => el === document.activeElement)) return
  }
  throw new Error(`"${name}" not reached with Tab`)
}

test('Enter presses the button focused with Tab', async ({ page }) => {
  await openReview(page)
  await tabTo(page, 'Settings')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Settings')).toBeVisible()
  await page.keyboard.press('Tab') // the close button
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Settings')).toBeHidden()

  await tabTo(page, 'Flip Board')
  await page.keyboard.press('Enter')
  await expect.poll(() => isFlipped(page)).toBe(true)
  await expect(page).toHaveURL(/move=6$/)

  // In Explain too, where Enter otherwise means "Got it!".
  await button(page, 'Explain').click()
  await expect(button(page, 'Got it!')).toBeVisible()
  await tabTo(page, 'Settings')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Settings')).toBeVisible()
  await expect(button(page, 'Got it!')).toBeVisible()
})

test('Enter stays "Next" after a mouse click on a button', async ({ page }) => {
  await openReview(page)
  await tabTo(page, 'Flip Board')
  await button(page, 'Flip Board').click()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/move=7$/)
  // Other keys in between don't turn the click into keyboard focus.
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/move=8$/)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/move=9$/)
  expect(await isFlipped(page)).toBe(true)

  // Nor does a dialog that hands the focus back.
  await button(page, 'Settings').click()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/move=10$/)
  await expect(heading(page, 'Settings')).toBeHidden()
})

test('a key pressed right after a step was applied is not lost', async ({ page }) => {
  await openReview(page)
  // The second press comes in the same frame, after the first step went to React but before it
  // rendered (the app's own frame callback is registered first, so it runs first).
  await page.evaluate(() => {
    const press = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    press()
    requestAnimationFrame(press)
  })
  await expect(page).toHaveURL(/move=8$/)
})
