import { type APIRequestContext, expect, test } from '@playwright/test'

import { devUser } from '../helpers/credentials.js'

// Public rendering against the dev app (FR-RENDER-01, FR-I18N-05, FR-PUB-03). Each run makes its own pages.
const run = Date.now().toString(36)

const api = async (request: APIRequestContext) => {
  const login = await request.post('/api/users/login', { data: devUser })
  const { token } = (await login.json()) as { token: string }
  const headers = { Authorization: `JWT ${token}` }
  return {
    create: async (data: object, locale = 'en') => {
      const res = await request.post(`/api/atelier-pages?locale=${locale}`, { data, headers })
      expect(res.status(), await res.text()).toBe(201)
      return ((await res.json()) as { doc: { id: number | string } }).doc
    },
    update: async (id: number | string, data: object, locale: string) => {
      const res = await request.patch(`/api/atelier-pages/${id}?locale=${locale}`, { data, headers })
      expect(res.status(), await res.text()).toBe(200)
    },
  }
}

test('a published page renders in English and in Arabic with dir="rtl"', async ({ page, request }) => {
  const pages = await api(request)
  const doc = await pages.create({
    _status: 'published',
    sections: [{ blockType: 'hero', ctaLabel: 'Go', ctaUrl: '/about', heading: `Hello ${run}` }],
    title: `E2E ${run}`,
  })
  await pages.update(doc.id, { slug: `صفحة-${run}`, _status: 'published', title: 'صفحة' }, 'ar')

  await page.goto(`/e2e-${run}`)
  await expect(page.getByRole('heading', { name: `Hello ${run}`, level: 1 })).toBeVisible()
  await expect(page.locator('[data-atelier-page]')).toHaveAttribute('dir', 'ltr')

  await page.goto(`/ar/${encodeURIComponent(`صفحة-${run}`)}`)
  await expect(page.locator('[data-atelier-page]')).toHaveAttribute('dir', 'rtl')
  await expect(page.locator('[data-atelier-page]')).toHaveAttribute('lang', 'ar')
  // no Arabic heading saved, so the English one shows (FR-I18N-04)
  await expect(page.getByRole('heading', { name: `Hello ${run}`, level: 1 })).toBeVisible()
})

test('drafts, unknown paths and the default-locale prefix', async ({ page, request }) => {
  const pages = await api(request)
  await pages.create({ title: `Draft ${run}` })
  expect((await page.goto(`/draft-${run}`))!.status()).toBe(404)
  expect((await page.goto(`/nothing-here-${run}`))!.status()).toBe(404)

  await page.goto(`/en/e2e-${run}`)
  await expect(page).toHaveURL(new RegExp(`/e2e-${run}$`))
})

test('sitemap and robots answer', async ({ request }) => {
  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.headers()['content-type']).toContain('xml')
  expect(await sitemap.text()).toContain('<urlset')
  expect(await (await request.get('/robots.txt')).text()).toContain('Sitemap:')
})
