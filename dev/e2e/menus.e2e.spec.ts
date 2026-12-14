import { expect, type Page, test } from '@playwright/test'

import { devUser } from '../helpers/credentials.js'

// The Menus screen and the public header that reads it (FR-MENU-01 to FR-MENU-05).
const run = Date.now().toString(36)

const item = (page: Page, label: string) => page.locator('.atelier-menus__item', { has: page.getByRole('button', { name: label, exact: true }) })
const add = async (page: Page, label: string, url: string) => {
  await page.getByRole('button', { name: 'Add item' }).click()
  const form = page.getByRole('group', { name: 'Menu item' })
  await form.getByLabel('Label', { exact: true }).fill(label)
  await form.getByLabel('A web address').check()
  await form.getByLabel('Web address', { exact: true }).fill(url)
}
const save = async (page: Page) => {
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
}
/** The public header's main menu as text, one line per link, children indented. */
const header = async (page: Page, path: string) => {
  const site = await page.context().newPage()
  await site.goto(path)
  const nav = site.getByRole('navigation', { name: 'Main' })
  const lines = await nav.locator('a').evaluateAll((links) => links.map((a) => `${'  '.repeat(a.closest('ul')!.parentElement!.closest('ul') ? 1 : 0)}${a.textContent}`))
  await site.close()
  return lines
}

test('Lina builds the main menu: add, nest, promote, hide, drag, delete, each live on save (FR-MENU-02)', async ({ page }) => {
  expect((await page.request.post('/api/users/login', { data: devUser })).ok()).toBe(true)
  const created = await page.request.post('/api/atelier-pages', { data: { slug: `menu-host-${run}`, _status: 'published', layout: 'site', title: 'Menu host' } })
  expect(created.status(), await created.text()).toBe(201)
  const host = `/menu-host-${run}`
  expect((await page.request.post('/api/globals/atelier-menus', { data: { locations: { footer: [], main: [] } } })).ok()).toBe(true)

  await page.setViewportSize({ height: 1000, width: 1400 })
  await page.goto('/admin/globals/atelier-menus')
  // both declared locations (FR-MENU-01)
  await expect(page.getByRole('tab', { name: 'Main menu' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Footer' })).toBeVisible()
  await page.getByRole('tab', { name: 'Main menu' }).click()

  await page.getByRole('button', { name: 'Add item' }).click()
  const form = page.getByRole('group', { name: 'Menu item' })
  await form.getByLabel('Label', { exact: true }).fill('Host')
  await form.getByLabel('Page', { exact: true }).selectOption({ label: `Menu host (/menu-host-${run})` })
  await add(page, 'Blog', '/blog')
  await add(page, 'Archive', '/blog/archive')
  await item(page, 'Archive').getByRole('button', { name: /^Nest/ }).click()
  await save(page)
  expect(await header(page, host)).toEqual(['Host', 'Blog', '  Archive'])

  await item(page, 'Archive').getByRole('button', { name: /out a level/ }).click()
  await item(page, 'Blog').getByRole('button', { name: 'Blog', exact: true }).click()
  await form.getByLabel(/^Hidden/).check()
  await save(page)
  expect(await header(page, host)).toEqual(['Host', 'Archive'])

  // drag Archive to the top
  const handle = item(page, 'Archive').getByRole('button', { name: 'Drag Archive' })
  const target = item(page, 'Host')
  const from = (await handle.boundingBox())!
  const to = (await target.boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(from.x + from.width / 2, to.y + 2, { steps: 12 })
  await page.mouse.up()
  await expect(page.locator('.atelier-menus__label').first()).toContainText('Archive')
  // dnd-kit swallows clicks for 50 ms after a drop; a person never clicks that fast, the test does
  await page.waitForTimeout(100)
  await save(page)
  expect(await header(page, host)).toEqual(['Archive', 'Host'])

  page.once('dialog', (d) => void d.accept())
  await item(page, 'Host').getByRole('button', { name: 'Delete Host' }).click()
  await save(page)
  expect(await header(page, host)).toEqual(['Archive'])

  // renaming the linked page's slug needs no menu edit (FR-MENU-03): covered in test/int/menus.int.spec.ts
})

test('an unsafe web address is flagged and refused on save (FR-MENU-05)', async ({ page }) => {
  expect((await page.request.post('/api/users/login', { data: devUser })).ok()).toBe(true)
  await page.goto('/admin/globals/atelier-menus')
  await page.getByRole('tab', { name: 'Footer' }).click()
  await add(page, 'Trap', 'javascript:alert(1)')
  await expect(page.getByText(/Use a web address/)).toBeVisible()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  const stored = (await (await page.request.get('/api/globals/atelier-menus?depth=0')).json()) as { locations: { footer: { label: string }[] } }
  expect(stored.locations.footer.map((i) => i.label)).not.toContain('Trap')
})
