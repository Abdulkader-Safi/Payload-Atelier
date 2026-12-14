import { expect, type Page, test } from '@playwright/test'

import { devUser } from '../helpers/credentials.js'

// Delete, undo and redo, and keyboard shortcuts (FR-EDIT-14, FR-EDIT-15, FR-EDIT-19).
const open = async (page: Page, headings: string[]) => {
  expect((await page.request.post('/api/users/login', { data: devUser })).ok()).toBe(true)
  const sections = headings.map((heading) => ({ blockType: 'hero', heading }))
  const res = await page.request.post('/api/atelier-pages', { data: { sections, title: `History ${Date.now().toString(36)}` } })
  const { id } = ((await res.json()) as { doc: { id: number | string } }).doc
  await page.setViewportSize({ height: 1000, width: 1600 })
  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=en`)
  await expect(page.locator('.atelier-row')).toHaveCount(headings.length)
  const stored = async () =>
    ((await (await page.request.get(`/api/atelier-pages/${id}?draft=true&depth=0&locale=en`)).json()) as { sections: { heading: string; hidden: boolean }[] }).sections.map(
      (s) => `${s.heading}${s.hidden ? ' (hidden)' : ''}`,
    )
  return { stored }
}

const rows = (page: Page) => page.locator('.atelier-rows__item')
/** What the list shows: each row's label, and whether it's hidden. */
const listed = (page: Page) => page.locator('.atelier-row').evaluateAll((els) => els.map((el) => el.textContent?.trim() ?? ''))
const menu = async (page: Page, index: number, action: string) => {
  await rows(page).nth(index).locator('summary').click()
  await rows(page).nth(index).getByRole('button', { name: action, exact: true }).click()
}

test('ten mixed changes undo back to the opening state and redo again (FR-EDIT-15)', async ({ page }) => {
  const { stored } = await open(page, ['One', 'Two', 'Three'])
  page.on('dialog', (d) => void d.accept())
  const opening = await listed(page)
  const undo = page.getByRole('button', { name: 'Undo', exact: true })
  const redo = page.getByRole('button', { name: 'Redo', exact: true })
  await expect(undo).toBeDisabled()

  await menu(page, 0, 'Move down') // Two, One, Three
  await menu(page, 2, 'Hide') // Three hidden
  await menu(page, 0, 'Duplicate') // Two, Two, One, Three
  await menu(page, 3, 'Move up') // Two, Two, Three, One
  await menu(page, 1, 'Delete') // Two, Three, One
  await page.locator('.atelier-row').nth(2).click()
  await page.getByRole('textbox', { name: /^Heading/ }).fill('Uno')
  await expect(page.locator('.atelier-save')).toHaveText(/Saving|Saved|Unsaved/)
  await page.getByRole('button', { name: '← Sections' }).click() // Two, Three, Uno
  await menu(page, 0, 'Hide')
  await menu(page, 1, 'Show')
  await menu(page, 2, 'Move up') // Two, Uno, Three
  await menu(page, 0, 'Duplicate')
  const end = await listed(page)
  // a hidden row shows "Hidden" in place of the block name
  expect(end).toEqual(['TwoHidden', 'TwoHidden', 'UnoHero', 'ThreeHero'])

  for (let i = 0; i < 10; i++) {
    await undo.click()
  }
  await expect(undo).toBeDisabled()
  expect(await listed(page)).toEqual(opening)
  await expect.poll(stored, { timeout: 15_000 }).toEqual(['One', 'Two', 'Three'])

  for (let i = 0; i < 10; i++) {
    await redo.click()
  }
  await expect(redo).toBeDisabled()
  expect(await listed(page)).toEqual(end)
  await expect.poll(stored, { timeout: 15_000 }).toEqual(['Two (hidden)', 'Two (hidden)', 'Uno', 'Three'])
})

test('delete asks first, and Ctrl/Cmd+Z right after puts the section back in place (FR-EDIT-14)', async ({ page }) => {
  const { stored } = await open(page, ['First', 'Second', 'Third'])
  page.once('dialog', (d) => {
    expect(d.message()).toContain('Delete "Second"?')
    void d.dismiss()
  })
  await menu(page, 1, 'Delete')
  await expect(page.locator('.atelier-row')).toHaveCount(3)

  page.once('dialog', (d) => void d.accept())
  await menu(page, 1, 'Delete')
  await expect(page.locator('.atelier-row')).toHaveCount(2)
  await expect.poll(stored, { timeout: 15_000 }).toEqual(['First', 'Third'])

  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator('.atelier-row').nth(1)).toContainText('Second')
  await expect.poll(stored, { timeout: 15_000 }).toEqual(['First', 'Second', 'Third'])
  await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect(page.locator('.atelier-row')).toHaveCount(2)
})

test('shortcuts: save now, Escape back to the list, and all of them listed (FR-EDIT-19)', async ({ page }) => {
  const { stored } = await open(page, ['Keys'])
  await page.locator('.atelier-row').first().click()
  await page.getByRole('textbox', { name: /^Heading/ }).fill('Keys saved')
  await page.keyboard.press('ControlOrMeta+s')
  // without waiting out the debounce
  await expect.poll(stored, { timeout: 3_000 }).toEqual(['Keys saved'])
  // Escape in a text field stays with the field; from elsewhere it goes back
  await page.getByRole('textbox', { name: /^Heading/ }).press('Escape')
  await expect(page.getByRole('region', { name: 'Section settings' })).toBeVisible()
  await page.getByRole('heading', { level: 2 }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('region', { name: 'Section settings' })).toBeHidden()
  await expect(page.locator('.atelier-row').first()).toBeFocused()

  await page.locator('summary', { hasText: 'Shortcuts' }).click()
  const list = page.getByRole('list', { name: 'Keyboard shortcuts' }).or(page.locator('.atelier-shortcuts'))
  for (const what of ['Undo', 'Redo', 'Save now', 'Back to the section list']) {
    await expect(list).toContainText(what)
  }
})
