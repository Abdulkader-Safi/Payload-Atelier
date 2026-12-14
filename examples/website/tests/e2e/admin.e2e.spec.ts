import { test, expect, Page } from '@playwright/test'
import { login } from '../helpers/login'
import { seedTestUser, cleanupTestUser, testUser } from '../helpers/seedUser'

test.describe('Admin Panel', () => {
  let page: Page

  test.beforeAll(async ({ browser }, testInfo) => {
    await seedTestUser()

    const context = await browser.newContext()
    page = await context.newPage()

    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    await cleanupTestUser()
  })

  test('can navigate to dashboard', async () => {
    await page.goto('http://localhost:3001/admin')
    await expect(page).toHaveURL('http://localhost:3001/admin')
    const dashboardArtifact = page.locator('span[title="Dashboard"]').first()
    await expect(dashboardArtifact).toBeVisible()
  })

  test('can navigate to list view', async () => {
    await page.goto('http://localhost:3001/admin/collections/users')
    await expect(page).toHaveURL('http://localhost:3001/admin/collections/users')
    const listViewArtifact = page.locator('h1', { hasText: 'Users' }).first()
    await expect(listViewArtifact).toBeVisible()
  })

  // The plugin's admin components must be in the import map, or the button never renders
  test('an Atelier page opens the page builder from Edit page', async () => {
    const res = await page.request.post('http://localhost:3001/api/atelier-pages', { data: { title: `Builder check ${Date.now()}` } })
    expect(res.ok()).toBe(true)
    const { doc } = (await res.json()) as { doc: { id: number | string } }
    try {
      await page.goto(`http://localhost:3001/admin/collections/atelier-pages/${doc.id}`)
      await page.getByRole('link', { name: 'Edit page' }).click()
      await expect(page).toHaveURL(new RegExp(`/admin/atelier/atelier-pages/${doc.id}`))
      await expect(page.getByRole('button', { name: 'Publish' })).toBeVisible()
    } finally {
      await page.request.delete(`http://localhost:3001/api/atelier-pages/${doc.id}`)
    }
  })

  test('a published Atelier page renders at its own address', async () => {
    const slug = `atelier-live-${Date.now()}`
    const res = await page.request.post('http://localhost:3001/api/atelier-pages', {
      data: { slug, _status: 'published', sections: [{ blockType: 'hero', heading: 'Live from Atelier' }], title: 'Live check' },
    })
    expect(res.ok()).toBe(true)
    const { doc } = (await res.json()) as { doc: { id: number | string } }
    try {
      await page.goto(`http://localhost:3001/${slug}`)
      await expect(page.getByRole('heading', { name: 'Live from Atelier' })).toBeVisible()
    } finally {
      await page.request.delete(`http://localhost:3001/api/atelier-pages/${doc.id}`)
    }
  })

  test('can navigate to edit view', async () => {
    await page.goto('http://localhost:3001/admin/collections/pages/create')
    await expect(page).toHaveURL(/\/admin\/collections\/pages\/[a-zA-Z0-9-_]+/)
    const editViewArtifact = page.locator('input[name="title"]')
    await expect(editViewArtifact).toBeVisible()
  })
})
