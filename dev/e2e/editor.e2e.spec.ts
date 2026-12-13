import { expect, type Page, test } from '@playwright/test'

import { devUser } from '../helpers/credentials.js'

// Editor shell (FR-EDIT-01, FR-EDIT-18).
const login = async (page: Page) => {
  const res = await page.request.post('/api/users/login', { data: devUser })
  expect(res.ok()).toBe(true)
}

const newPage = async (page: Page) => {
  const res = await page.request.post('/api/atelier-pages', { data: { title: `Editor ${Date.now().toString(36)}` } })
  expect(res.status(), await res.text()).toBe(201)
  return ((await res.json()) as { doc: { id: number | string } }).doc.id
}

test('Edit page opens the editor at its own URL and Back returns', async ({ page }) => {
  await login(page)
  const id = await newPage(page)
  await page.goto(`/admin/collections/atelier-pages/${id}`)
  await page.getByRole('link', { name: 'Edit page' }).click()
  await expect(page).toHaveURL(new RegExp(`/admin/atelier/atelier-pages/${id}$`))
  await expect(page.locator('.atelier-editor')).toBeVisible()
  // no admin nav chrome
  await expect(page.locator('.nav')).toHaveCount(0)
  await page.goBack()
  await expect(page).toHaveURL(new RegExp(`/admin/collections/atelier-pages/${id}$`))
})

test('below 1024 px the editor asks for a larger screen and links to settings', async ({ page }) => {
  await login(page)
  const id = await newPage(page)
  await page.setViewportSize({ height: 800, width: 900 })
  await page.goto(`/admin/atelier/atelier-pages/${id}`)
  await expect(page.getByRole('heading', { name: 'Use a larger screen' })).toBeVisible()
  await expect(page.locator('.atelier-editor')).toBeHidden()
  await page.getByRole('link', { name: 'Open page settings instead' }).click()
  await expect(page).toHaveURL(new RegExp(`/admin/collections/atelier-pages/${id}$`))
})
