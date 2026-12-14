import { expect, type Page, test } from '@playwright/test'

import { devUser, editorUser } from '../helpers/credentials.js'

// Share links, publish permission and the revisions link (FR-PUB-04 to FR-PUB-06, FR-EDIT-20).
const run = Date.now().toString(36)

const openAs = async (page: Page, user: typeof devUser, heading: string) => {
  expect((await page.request.post('/api/users/login', { data: user })).ok()).toBe(true)
  const res = await page.request.post('/api/atelier-pages?draft=true', { data: { slug: `pub-${heading.toLowerCase().replace(/\W+/g, '-')}-${run}`, sections: [{ blockType: 'hero', heading }], title: heading } })
  expect(res.status(), await res.text()).toBe(201)
  const { id } = ((await res.json()) as { doc: { id: number | string } }).doc
  await page.setViewportSize({ height: 1000, width: 1600 })
  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=en`)
  return id
}

test('a share link shows the draft to a fresh browser with no login, and a tampered one is a 404 (FR-PUB-05, FR-EDIT-20)', async ({ browser, page }) => {
  await openAs(page, devUser, 'Shared draft')
  await page.getByText('Share', { exact: true }).click()
  const field = page.getByLabel(/Anyone with this link sees the draft/)
  await expect(field).toHaveValue(/atelier-preview=/)
  await expect(page.locator('.atelier-share')).toContainText('24 hours')
  const url = await field.inputValue()

  const stranger = await browser.newContext()
  const fresh = await stranger.newPage()
  const res = await fresh.goto(url)
  expect(res?.status()).toBe(200)
  await expect(fresh.getByRole('heading', { name: 'Shared draft' })).toBeVisible()
  // never cached by a shared cache, never indexed
  expect(res?.headers()['cache-control']).toMatch(/private|no-store/)
  await expect(fresh.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)

  const tampered = url.replace(/atelier-preview=([^.]+)\.(.)/, (_, body: string, c: string) => `atelier-preview=${body}.${c === 'A' ? 'B' : 'A'}`)
  expect((await fresh.goto(tampered))?.status()).toBe(404)
  // and the page itself isn't published
  expect((await fresh.goto(new URL(url).pathname))?.status()).toBe(404)
  await stranger.close()
})

test('an editor without publish access sees Publish disabled with the reason, and the server agrees (FR-PUB-06)', async ({ page }) => {
  const id = await openAs(page, editorUser, 'Lina draft')
  const publish = page.getByRole('button', { name: 'Publish' })
  await expect(publish).toHaveAttribute('aria-disabled', 'true')
  await expect(publish).toHaveAttribute('title', /publish access/)
  await publish.click({ force: true })
  await expect(page.locator('.atelier-badge')).toHaveText('Draft')
  expect((await page.request.post('/api/atelier/publish', { data: { pageId: id } })).status()).toBe(403)
})

test('an admin can publish, and Revisions opens the page versions (FR-PUB-04)', async ({ page }) => {
  const id = await openAs(page, devUser, 'Admin page')
  const publish = page.getByRole('button', { name: 'Publish' })
  await expect(publish).not.toHaveAttribute('aria-disabled', 'true')
  await publish.click()
  await expect(page.locator('.atelier-badge')).toHaveText('Published')
  await page.getByRole('link', { name: 'Revisions' }).click()
  await expect(page).toHaveURL(new RegExp(`/admin/collections/atelier-pages/${id}/versions`))
})
