import { expect, type Page, test } from '@playwright/test'

import { devUser } from '../helpers/credentials.js'

// The live preview (FR-EDIT-03 to FR-EDIT-05, FR-EDIT-08, NFR-01).
const open = async (page: Page, sections: object[]) => {
  expect((await page.request.post('/api/users/login', { data: devUser })).ok()).toBe(true)
  const res = await page.request.post('/api/atelier-pages', { data: { sections, title: `Preview ${Date.now().toString(36)}` } })
  expect(res.status(), await res.text()).toBe(201)
  const { id } = ((await res.json()) as { doc: { id: number | string } }).doc
  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=en`)
  const frame = page.frameLocator('iframe[title^="Preview of"]')
  return { id, frame }
}

test('the preview shows the draft and follows typing within 1 s (FR-EDIT-04, NFR-01)', async ({ page }) => {
  const { frame } = await open(page, [{ blockType: 'hero', heading: 'Draft heading' }])
  // the real page: the site's layout and Tailwind styles around the draft (FR-EDIT-03)
  await expect(frame.locator('[data-layout="site"]')).toBeVisible()
  await expect(frame.getByRole('heading', { name: 'Draft heading' })).toBeVisible()
  await expect(page.locator('.atelier-frame__warning')).toHaveCount(0)

  await page.locator('.atelier-row').first().click()
  const field = page.locator('#field-sections__0__heading')
  // one untimed edit first: next dev compiles the save route and the refresh on first use
  await field.fill('Warm-up edit')
  await expect(frame.getByRole('heading', { name: 'Warm-up edit' })).toBeVisible({ timeout: 10_000 })
  const timings: number[] = []
  // each save's status and duration, relative to the edit, so a slow run shows where the time went
  const saves: string[] = []
  let typed = 0
  page.on('requestfinished', (req) => {
    if (req.method() === 'PATCH' && req.url().includes('/api/atelier-pages/')) {
      void req.response().then((res) => saves.push(`save ${res?.status()} sent +${Math.round(req.timing().startTime - typed)} took ${Math.round(req.timing().responseEnd)}ms`))
    }
  })
  for (const text of ['First edit', 'Second edit', 'Third edit']) {
    saves.length = 0
    await field.fill(text)
    typed = Date.now()
    await expect(frame.getByRole('heading', { name: text })).toBeVisible({ timeout: 5000 })
    timings.push(Date.now() - typed)
    if (timings.at(-1)! >= 1000) {
      console.log(`[atelier] slow edit "${text}": ${saves.join('; ') || 'no save seen'}`)
    }
  }
  console.log(`[atelier] preview latency ms: ${timings.join(', ')}`)
  // On CI the dev-mode jobs leave the 1 s check to the production-build job: `next dev`
  // compiles on first use, which measured up to 1.5 s there.
  if (!process.env.CI || process.env.E2E_PROD) {
    expect(Math.max(...timings)).toBeLessThan(1000)
  }
})

test('clicking a section in the preview selects it (FR-EDIT-08)', async ({ page }) => {
  const { frame } = await open(page, [
    { blockType: 'hero', heading: 'First section' },
    { blockType: 'richText', heading: 'The FAQ' },
  ])
  await frame.getByRole('heading', { name: 'The FAQ' }).click()
  await expect(page.locator('#field-sections__0__heading')).toHaveValue('The FAQ')
})

test('an update keeps the preview scrolled where it was (FR-EDIT-05)', async ({ page }) => {
  const filler = Array.from({ length: 8 }, (_, i) => ({ blockType: 'hero', heading: `Filler ${i}` }))
  const { frame } = await open(page, [...filler, { blockType: 'hero', heading: 'Footer section' }])
  const footer = frame.getByRole('heading', { name: 'Footer section' })
  await footer.scrollIntoViewIfNeeded()
  const before = await frame.locator('html').evaluate(() => window.scrollY)
  expect(before).toBeGreaterThan(0)
  await footer.click()
  await page.locator('#field-sections__0__heading').fill('Footer edited')
  await expect(frame.getByRole('heading', { name: 'Footer edited' })).toBeInViewport()
  expect(await frame.locator('html').evaluate(() => window.scrollY)).toBe(before)
})

test('hidden sections stay in the preview, dimmed', async ({ page }) => {
  const { frame } = await open(page, [{ blockType: 'hero', heading: 'Now you see me', hidden: true }])
  const block = frame.locator('[data-atelier-block]').first()
  await expect(block).toBeVisible()
  expect(Number(await block.evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(1)
})

test('Preview opens the draft and a bad token is a 404', async ({ page }) => {
  await open(page, [{ blockType: 'hero', heading: 'Only in the draft' }])
  const href = await page.getByRole('link', { name: 'Preview' }).getAttribute('href')
  expect(href).toContain('atelier-preview=')
  const previewHtml = await (await page.request.get(href!)).text()
  expect(previewHtml).toContain('Only in the draft')
  expect(previewHtml, 'no structured data in a preview').not.toContain('application/ld+json')
  expect((await page.request.get(href!.replace(/atelier-preview=[^&]+/, 'atelier-preview=forged'))).status()).toBe(404)
  // a draft-only page has nothing live yet
  await expect(page.getByRole('link', { name: 'View live' })).toHaveCount(0)
})

test('the width switcher sizes the preview and is remembered (FR-EDIT-06)', async ({ page }) => {
  await open(page, [{ blockType: 'hero', heading: 'Widths' }])
  const iframe = page.locator('iframe[title^="Preview of"]')
  const widths = page.getByRole('group', { name: 'Preview width' })
  await expect(widths.getByRole('button', { name: 'Desktop' })).toHaveAttribute('aria-pressed', 'true')
  await widths.getByRole('button', { name: 'Mobile' }).click()
  await expect(iframe).toHaveCSS('width', '390px')
  await page.reload()
  await expect(page.getByRole('group', { name: 'Preview width' }).getByRole('button', { name: 'Mobile' })).toHaveAttribute('aria-pressed', 'true')
  await expect(iframe).toHaveCSS('width', '390px')
  await page.getByRole('group', { name: 'Preview width' }).getByRole('button', { name: 'Desktop' }).click()
})

test('the locale switcher reloads the editor in that language (FR-EDIT-07)', async ({ page }) => {
  const { frame } = await open(page, [{ blockType: 'hero', heading: 'English heading' }])
  await expect(frame.getByRole('heading', { name: 'English heading' })).toBeVisible()
  await page.getByRole('combobox', { name: 'Editing language' }).selectOption('ar')
  await expect(page).toHaveURL(/locale=ar/)
  await expect(page.locator('iframe[title^="Preview of"]')).toHaveAttribute('src', /^\/ar[/?]/)
  await expect(frame.locator('[data-atelier-page]')).toHaveAttribute('dir', 'rtl')
  // back to English so later tests start there
  // the reloaded editor may still be hydrating, so retry until the switch takes
  await expect(async () => {
    await page.getByRole('combobox', { name: 'Editing language' }).selectOption('en')
    await expect(page).toHaveURL(/locale=en/, { timeout: 1000 })
  }).toPass()
})

test('layout and tokens come from the same place in the preview and the public page (FR-LAYOUT-02, FR-TOKEN-02)', async ({ page }) => {
  const slug = `layout-${Date.now().toString(36)}`
  const { id, frame } = await open(page, [{ blockType: 'hero', heading: 'Layout check' }])
  await expect(frame.locator('[data-layout="site"]')).toBeVisible()
  const token = (f: typeof frame) =>
    f.locator('[data-atelier-page]').evaluate((el) => getComputedStyle(el).getPropertyValue('--atelier-color-primary').trim())
  const previewToken = await token(frame)
  expect(previewToken).not.toBe('')

  // switch to the bare layout: the preview drops the header
  expect((await page.request.patch(`/api/atelier-pages/${id}?draft=true`, { data: { slug, layout: 'bare' } })).ok()).toBe(true)
  await page.reload()
  await expect(frame.getByRole('heading', { name: 'Layout check' })).toBeVisible()
  await expect(frame.locator('[data-layout="site"]')).toHaveCount(0)

  // after publish the public page has the same shell and the same token value
  await page.getByRole('button', { name: 'Publish' }).click()
  await expect(page.locator('.atelier-badge')).toHaveText('Published')
  const live = await page.context().newPage()
  await live.goto(`/${slug}`)
  await expect(live.getByRole('heading', { name: 'Layout check' })).toBeVisible()
  await expect(live.locator('[data-layout="site"]')).toHaveCount(0)
  expect(await live.locator('[data-atelier-page]').evaluate((el) => getComputedStyle(el).getPropertyValue('--atelier-color-primary').trim())).toBe(previewToken)
})
