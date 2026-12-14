import { expect, type Page, test } from '@playwright/test'

import { devUser } from '../helpers/credentials.js'

// Per-device style values (FR-RESP-01, FR-RESP-02).
const run = Date.now().toString(36)

const padding = async (page: Page, width: number) => {
  await page.setViewportSize({ height: 900, width })
  return page.locator('[data-atelier-block]').first().evaluate((el) => getComputedStyle(el).paddingTop)
}

test('spacing follows the device: desktop, tablet override, mobile override', async ({ page }) => {
  expect((await page.request.post('/api/users/login', { data: devUser })).ok()).toBe(true)
  const publish = async (slug: string, value: object) => {
    const created = await page.request.post('/api/atelier-pages?locale=en&draft=true', {
      data: { slug, sections: [{ blockType: 'hero', heading: 'Spacing', padding: value }], title: slug },
    })
    expect(created.status(), await created.text()).toBe(201)
    const { id } = ((await created.json()) as { doc: { id: number | string } }).doc
    expect((await page.request.post('/api/atelier/publish', { data: { pageId: id } })).ok()).toBe(true)
  }

  await publish(`resp-${run}`, { desktop: 'loose', mobile: 'none' })
  await page.goto(`/resp-${run}`)
  const loose = await padding(page, 1280)
  expect(parseFloat(loose)).toBeGreaterThan(0)
  expect(await padding(page, 820)).toBe(loose) // no tablet value: desktop cascades
  expect(await padding(page, 390)).toBe('0px')

  // a tablet value with no mobile value applies on tablets and phones
  await publish(`resp-tab-${run}`, { desktop: 'loose', tablet: 'none' })
  await page.goto(`/resp-tab-${run}`)
  expect(await padding(page, 1280)).toBe(loose)
  expect(await padding(page, 820)).toBe('0px')
  expect(await padding(page, 390)).toBe('0px')

  // still no plugin JavaScript on the public page
  const html = await (await page.request.get(`/resp-tab-${run}`)).text()
  expect(html).not.toContain('atelier-preview')
})

test('the preview shows each device value at its width (FR-RESP-02)', async ({ page }) => {
  expect((await page.request.post('/api/users/login', { data: devUser })).ok()).toBe(true)
  const res = await page.request.post('/api/atelier-pages', { data: { sections: [{ blockType: 'hero', heading: 'Preview spacing', padding: { desktop: 'loose', mobile: 'none' } }], title: `Resp preview ${run}` } })
  const { id } = ((await res.json()) as { doc: { id: number | string } }).doc
  await page.setViewportSize({ height: 900, width: 1600 })
  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=en`)
  const block = page.frameLocator('iframe[title^="Preview of"]').locator('[data-atelier-block]').first()
  const widths = page.getByRole('group', { name: 'Preview width' })
  const pad = () => block.evaluate((el) => getComputedStyle(el).paddingTop)
  await widths.getByRole('button', { name: 'Desktop' }).click()
  await expect.poll(pad).not.toBe('0px')
  const desktop = await pad()
  await widths.getByRole('button', { name: 'Tablet' }).click()
  await expect.poll(pad).toBe(desktop)
  await widths.getByRole('button', { name: 'Mobile' }).click()
  await expect.poll(pad).toBe('0px')
  await widths.getByRole('button', { name: 'Desktop' }).click()
})

test('a section hidden on mobile shows on desktop and tablet only, and the list marks it (FR-RESP-04)', async ({ page }) => {
  expect((await page.request.post('/api/users/login', { data: devUser })).ok()).toBe(true)
  const sections = [
    { blockType: 'hero', heading: 'Everywhere' },
    { blockType: 'hero', heading: 'Not on phones', hideOn: ['mobile'] },
  ]
  const created = await page.request.post('/api/atelier-pages?locale=en&draft=true', { data: { slug: `hide-${run}`, sections, title: 'Hide' } })
  const { id } = ((await created.json()) as { doc: { id: number | string } }).doc
  expect((await page.request.post('/api/atelier/publish', { data: { pageId: id } })).ok()).toBe(true)

  await page.goto(`/hide-${run}`)
  const heading = page.getByRole('heading', { name: 'Not on phones' })
  for (const [width, visible] of [[1280, true], [820, true], [390, false]] as const) {
    await page.setViewportSize({ height: 900, width })
    await (visible ? expect(heading).toBeVisible() : expect(heading).toBeHidden())
  }

  // the editor keeps it, dimmed at the mobile width, and says so in the list
  await page.setViewportSize({ height: 900, width: 1600 })
  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=en`)
  await expect(page.locator('.atelier-row', { hasText: 'Not on phones' })).toContainText('Hidden on mobile')
  const block = page.frameLocator('iframe[title^="Preview of"]').locator('[data-atelier-block]').nth(1)
  await page.getByRole('group', { name: 'Preview width' }).getByRole('button', { name: 'Mobile' }).click()
  await expect(block).toBeVisible()
  await expect.poll(() => block.evaluate((el) => Number(getComputedStyle(el).opacity))).toBeLessThan(1)
  await page.getByRole('group', { name: 'Preview width' }).getByRole('button', { name: 'Desktop' }).click()
  await expect.poll(() => block.evaluate((el) => Number(getComputedStyle(el).opacity))).toBe(1)
})

test('responsive fields edit the device the preview shows, and Reset brings back the inherited value (FR-RESP-03)', async ({ page }) => {
  expect((await page.request.post('/api/users/login', { data: devUser })).ok()).toBe(true)
  const res = await page.request.post('/api/atelier-pages', { data: { sections: [{ blockType: 'hero', heading: 'Device fields', padding: { desktop: 'loose' } }], title: `Resp editor ${run}` } })
  const { id } = ((await res.json()) as { doc: { id: number | string } }).doc
  const stored = async () =>
    ((await (await page.request.get(`/api/atelier-pages/${id}?draft=true&depth=0`)).json()) as { sections: { padding: Record<string, null | string> }[] }).sections[0].padding
  await page.setViewportSize({ height: 1000, width: 1600 })
  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=en`)
  const widths = page.getByRole('group', { name: 'Preview width' })
  const block = page.frameLocator('iframe[title^="Preview of"]').locator('[data-atelier-block]').first()
  const pad = () => block.evaluate((el) => getComputedStyle(el).paddingTop)

  await page.locator('.atelier-row').first().click()
  await page.getByRole('button', { name: 'Toggle block' }).first().click()
  const spacing = page.locator('.atelier-responsive').filter({ hasText: 'Vertical spacing' })
  await expect(spacing.locator('.atelier-badge')).toHaveText('Desktop')
  const desktopPad = await pad()

  await widths.getByRole('button', { name: 'Mobile' }).click()
  await expect(spacing.locator('.atelier-badge')).toHaveText('Mobile')
  // nothing set for mobile yet: the inherited desktop value shows as the placeholder
  await expect(spacing).toContainText('Loose (from desktop)')
  await spacing.locator('#field-sections__0__padding__mobile').click()
  await page.getByRole('option', { name: 'None', exact: true }).click()
  await expect(spacing).toContainText('Set for mobile')
  await expect.poll(stored, { timeout: 10_000 }).toMatchObject({ desktop: 'loose', mobile: 'none' })
  expect((await stored()).tablet ?? null).toBeNull()
  await expect.poll(pad).toBe('0px')

  await spacing.getByRole('button', { name: 'Reset' }).click()
  await expect.poll(async () => (await stored()).mobile ?? null, { timeout: 10_000 }).toBeNull()
  await expect.poll(pad).toBe(desktopPad)
  await expect(spacing).not.toContainText('Set for mobile')
  await widths.getByRole('button', { name: 'Desktop' }).click()
})
