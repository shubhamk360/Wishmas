import { test, expect } from '@playwright/test'

test('homepage, category navigation, preview and keyboard dismissal', async ({ page }, info) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Make a wish.')
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('article')).toHaveCount(6)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    page.viewportSize()!.width,
  )
  expect(
    await page.locator('.artwork img').evaluate((im) => (im as HTMLImageElement).naturalWidth),
  ).toBeGreaterThan(0)
  await page.screenshot({
    path: 'test-results/home-' + info.project.name + '.png',
    fullPage: true,
    animations: 'disabled',
  })
  await page.screenshot({
    path: 'test-results/hero-' + info.project.name + '.png',
    animations: 'disabled',
  })
  await page.getByRole('button', { name: 'Pause animations' }).click()
  await expect(page.getByRole('button', { name: 'Play animations' })).toBeVisible()
  await page.getByRole('link', { name: 'Education' }).click()
  await expect(page.locator('article')).toHaveCount(1)
  await page.getByRole('button', { name: 'Be my Santa' }).click()
  await expect(page.getByRole('dialog')).toContainText('₹350 left')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('link', { name: 'Electronics' }).click()
  await page.getByText('Show all letters').click()
  await expect(page.locator('article')).toHaveCount(6)
  if (await page.locator('#menu').isVisible()) await page.locator('#menu').click()
  await page.getByRole('link', { name: 'Pre-loved' }).click()
  await expect(page.locator('article')).toHaveCount(2)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('dialog')).toContainText('Sign in')
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await page.locator('.hero-actions button').click()
  await expect(page.getByRole('dialog')).toContainText('Send a letter')
  expect(errors).toEqual([])
})

test('reduced motion, budget reveal and tree preview', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('#top')).toHaveClass('paused')
  const budget = page.getByRole('spinbutton')
  await budget.fill('349')
  await page.getByRole('button', { name: 'Surprise me' }).click()
  await expect(page.getByText(/No letter fits/)).toBeVisible()
  await budget.fill('500')
  await page.getByRole('button', { name: 'Surprise me' }).click()
  const first = await page.locator('.picked').innerText()
  await page.getByRole('button', { name: 'Pick again' }).click()
  await expect(page.locator('.picked')).not.toHaveText(first)
  await expect(page.locator('.pine button')).toHaveCount(2)
  await page.locator('.pine button').first().click()
  await expect(page.getByRole('dialog')).toContainText('School backpack')
})
