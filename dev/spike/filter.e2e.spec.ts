import { expect, test } from '@playwright/test'

// M0 spike 5: the native block picker only offers blocks the page type allows.
test('block picker follows the page type', async ({ page }) => {
  await page.goto('/admin')
  await page.fill('#field-email', 'dev@payloadcms.com')
  await page.fill('#field-password', 'test')
  await page.click('.form-submit button')
  await expect(page).toHaveTitle(/Dashboard/)

  const picker = async () => {
    await page.locator('#field-sections').getByRole('button', { name: /add/i }).last().click()
    const drawer = page.locator('.drawer--is-open')
    await expect(drawer).toBeVisible()
    const names = (await drawer.locator('.blocks-drawer__block').allInnerTexts()).map((t) => t.trim()).sort()
    await page.keyboard.press('Escape')
    await expect(drawer).toHaveCount(0)
    return names
  }

  await page.goto('/admin/collections/spike-pages/create')
  expect(await picker()).toEqual(['Spike', 'Spike Quote'])

  // switch the page type to post: the form-state round trip re-runs filterOptions
  await page.locator('#field-pageType').click()
  await page.locator('.rs__option', { hasText: 'post' }).click()
  await expect.poll(picker, { timeout: 10_000 }).toEqual(['Spike'])
})
