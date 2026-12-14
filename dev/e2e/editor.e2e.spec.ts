import { expect, type Page, test } from '@playwright/test'

import { devUser } from '../helpers/credentials.js'

// The editor (M2). Payload remembers each user's admin locale, so tests that read values name the locale.
const login = async (page: Page) => {
  const res = await page.request.post('/api/users/login', { data: devUser })
  expect(res.ok()).toBe(true)
}

const newPage = async (page: Page, sections: object[] = []) => {
  const res = await page.request.post('/api/atelier-pages', { data: { sections, title: `Editor ${Date.now().toString(36)}` } })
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
  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=en`)
  await expect(page.getByRole('heading', { name: 'Use a larger screen' })).toBeVisible()
  await expect(page.locator('.atelier-editor')).toBeHidden()
  await page.getByRole('link', { name: 'Open page settings instead' }).click()
  await expect(page).toHaveURL(new RegExp(`/admin/collections/atelier-pages/${id}$`))
})

test('sections are listed by their label field and open into their settings', async ({ page }) => {
  await login(page)
  const id = await newPage(page, [
    { blockType: 'hero', heading: 'We build for the Gulf' },
    { blockType: 'richText', heading: '' },
  ])
  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=en`)
  const rows = page.locator('.atelier-row')
  // FR-BLOCK-09: the heading labels the row; a blank heading falls back to the block label
  await expect(rows.nth(0)).toContainText('We build for the Gulf')
  await expect(rows.nth(1).locator('.atelier-row__label')).toHaveText('Rich text')

  // FR-EDIT-02: a row opens its own fields; Back returns with the same row focused
  await rows.nth(0).click()
  const heading = page.locator('#field-sections__0__heading')
  await expect(heading).toHaveValue('We build for the Gulf')
  await heading.fill('Built in Kuwait')
  await page.getByRole('button', { name: '← Sections' }).click()
  await expect(rows.nth(0)).toBeFocused()
  await expect(rows.nth(0)).toContainText('Built in Kuwait')
})

test('rich text is editable and each locale edits its own values', async ({ page }) => {
  await login(page)
  const id = await newPage(page, [{ blockType: 'richText', heading: 'English heading' }])
  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=en`)
  await page.locator('.atelier-row').first().click()
  await expect(page.locator('[contenteditable="true"]').first()).toBeVisible()

  // no Arabic value yet: the list falls back to the block label, and the field is empty
  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=ar`)
  await expect(page.locator('.atelier-row__label').first()).toHaveText('Rich text')
  await page.locator('.atelier-row').first().click()
  await expect(page.locator('#field-sections__0__heading')).toHaveValue('')
})

test('an edit autosaves the draft, and reopening shows it', async ({ page }) => {
  await login(page)
  const id = await newPage(page, [{ blockType: 'hero', heading: 'Before' }])
  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=en`)
  await expect(page.locator('.atelier-badge')).toHaveText('Draft')
  await page.locator('.atelier-row').first().click()
  await page.locator('#field-sections__0__heading').fill('After')
  await expect(page.locator('.atelier-save')).toHaveText('Saved')
  // FR-EDIT-16: closing 3 s after the edit and reopening keeps it
  await page.waitForTimeout(3000)
  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=en`)
  await expect(page.locator('.atelier-row').first()).toContainText('After')
  await expect(page.locator('.atelier-badge')).toHaveText('Draft')
})

test('editing a published page shows unpublished changes until Publish', async ({ page }) => {
  await login(page)
  const id = await newPage(page, [{ blockType: 'hero', heading: 'Live heading' }])
  const pub = await page.request.post('/api/atelier/publish', { data: { pageId: id } })
  expect(pub.ok(), await pub.text()).toBe(true)

  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=en`)
  const badge = page.locator('.atelier-badge')
  await expect(badge).toHaveText('Published')
  await expect(page.getByRole('button', { name: 'Publish' })).toBeDisabled()

  await page.locator('.atelier-row').first().click()
  await page.locator('#field-sections__0__heading').fill('Edited heading')
  await expect(page.locator('.atelier-save')).toHaveText('Saved')
  await expect(badge).toHaveText('Unpublished changes')

  // reloading keeps the badge: the status comes from the stored draft
  await page.reload()
  await expect(badge).toHaveText('Unpublished changes')
  await expect(page.locator('.atelier-row').first()).toContainText('Edited heading')

  await page.getByRole('button', { name: 'Publish' }).click()
  await expect(badge).toHaveText('Published')
  const live = await page.getByRole('link', { name: 'View live' }).getAttribute('href')
  expect(await (await page.request.get(live!)).text()).toContain('Edited heading')
  const res = await page.request.get(`/api/atelier-pages/${id}?depth=0`)
  expect(((await res.json()) as { sections: { heading: string }[] }).sections[0].heading).toBe('Edited heading')
})

test('the picker groups blocks by category and inserts where asked', async ({ page }) => {
  await login(page)
  const id = await newPage(page, [
    { blockType: 'hero', heading: 'One' },
    { blockType: 'hero', heading: 'Two' },
    { blockType: 'hero', heading: 'Three' },
  ])
  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=en`)

  // FR-EDIT-10: "add below" on section 2 makes the new section third
  await page.getByLabel('Actions for Two').click()
  await page.getByRole('button', { name: 'Add below' }).click()
  const picker = page.getByRole('dialog', { name: 'Add section' })
  await expect(picker.getByRole('searchbox')).toBeFocused()

  // FR-EDIT-09: each category once, its blocks under it
  const headings = await picker.locator('h3').allTextContents()
  expect(new Set(headings).size).toBe(headings.length)
  // a block with a thumbnail shows it; one without shows only its icon and label
  await expect(picker.getByRole('button', { name: 'Note' }).locator('img')).toHaveAttribute('src', /^data:image\/svg\+xml/)
  await expect(picker.getByRole('button', { name: 'Rich text' }).locator('img')).toHaveCount(0)
  await picker.getByRole('searchbox').fill('rich')
  await expect(picker.locator('.atelier-picker__block')).toHaveText(['Rich text'])
  await picker.getByRole('searchbox').fill('zzz')
  await expect(picker).toContainText('No section matches "zzz".')
  await picker.getByRole('searchbox').fill('')
  await picker.getByRole('button', { name: 'Rich text' }).click()

  // the new row opens into its settings; Back shows it third
  await expect(page.locator('#field-sections__0__heading')).toBeVisible()
  await page.locator('#field-sections__0__heading').fill('Inserted')
  await page.getByRole('button', { name: '← Sections' }).click()
  await expect(page.locator('.atelier-row__label')).toHaveText(['One', 'Two', 'Inserted', 'Three'])

  // and it saved
  await expect(page.locator('.atelier-save')).toHaveText('Saved')
  await page.reload()
  await expect(page.locator('.atelier-row__label')).toHaveText(['One', 'Two', 'Inserted', 'Three'])
})

test('an empty page invites the first section', async ({ page }) => {
  await login(page)
  const id = await newPage(page)
  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=en`)
  await expect(page.getByText('Add your first section')).toBeVisible()
  await page.getByRole('button', { name: 'Add section' }).click()
  await page.getByRole('dialog', { name: 'Add section' }).getByRole('button', { name: 'Hero' }).click()
  // a new row starts from the block's defaults (FR-BLOCK-04)
  await expect(page.locator('#field-sections__0__heading')).toHaveValue('A headline that earns the scroll')
  await page.getByRole('button', { name: '← Sections' }).click()
  await expect(page.locator('.atelier-row__label')).toHaveText(['A headline that earns the scroll'])
})

const three = [
  { blockType: 'hero', heading: 'One' },
  { blockType: 'hero', heading: 'Two' },
  { blockType: 'hero', heading: 'Three' },
]
const labels = (page: Page) => page.locator('.atelier-row__label')

test('sections reorder by drag and by keyboard (FR-EDIT-11)', async ({ page }) => {
  await login(page)
  const id = await newPage(page, three)
  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=en`)

  // drag "One" below "Three"
  const from = await page.getByLabel('Drag One').boundingBox()
  const to = await page.getByLabel('Drag Three').boundingBox()
  await page.mouse.move(from!.x + from!.width / 2, from!.y + from!.height / 2)
  await page.mouse.down()
  await page.mouse.move(from!.x + from!.width / 2, from!.y + 20, { steps: 5 })
  await page.mouse.move(to!.x + to!.width / 2, to!.y + to!.height / 2 + 10, { steps: 10 })
  await page.mouse.up()
  await expect(labels(page)).toHaveText(['Two', 'Three', 'One'])

  // keyboard drag: Space picks up, arrows move, Space drops
  await page.getByLabel('Drag One').focus()
  // dnd-kit measures the list after each key, so press at a person's pace
  for (const key of ['Space', 'ArrowUp', 'Space']) {
    await page.keyboard.press(key)
    await page.waitForTimeout(150)
  }
  await expect(labels(page)).toHaveText(['Two', 'One', 'Three'])

  // the menu's move buttons from the keyboard, twice in a row
  await page.getByLabel('Actions for One').press('Enter')
  await page.getByRole('button', { name: 'Move up' }).press('Enter')
  await expect(labels(page)).toHaveText(['One', 'Two', 'Three'])
  await expect(page.locator('.atelier-row', { hasText: 'One' })).toBeFocused()
  await page.getByLabel('Actions for Three').press('Enter')
  await page.getByRole('button', { name: 'Move up' }).press('Enter')
  await page.getByLabel('Actions for Three').press('Enter')
  await page.getByRole('button', { name: 'Move up' }).press('Enter')
  await expect(labels(page)).toHaveText(['Three', 'One', 'Two'])

  await expect(page.locator('.atelier-save')).toHaveText('Saved')
  await page.reload()
  await expect(labels(page)).toHaveText(['Three', 'One', 'Two'])
})

test('a duplicate lands below with its own values (FR-EDIT-12)', async ({ page }) => {
  await login(page)
  const id = await newPage(page, three)
  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=en`)
  await page.getByLabel('Actions for Two').click()
  await page.getByRole('button', { name: 'Duplicate' }).click()
  await expect(labels(page)).toHaveText(['One', 'Two', 'Two', 'Three'])

  await page.locator('.atelier-row').nth(2).click()
  await page.locator('#field-sections__0__heading').fill('Copy')
  await page.getByRole('button', { name: '← Sections' }).click()
  await expect(labels(page)).toHaveText(['One', 'Two', 'Copy', 'Three'])

  await expect(page.locator('.atelier-save')).toHaveText('Saved')
  await page.reload()
  await expect(labels(page)).toHaveText(['One', 'Two', 'Copy', 'Three'])
})

test('a hidden section stays in the editor and is missing from the published page (FR-EDIT-13)', async ({ page }) => {
  await login(page)
  const id = await newPage(page, [
    { blockType: 'hero', heading: `Shown ${Date.now()}` },
    { blockType: 'hero', heading: `Secret ${Date.now()}` },
  ])
  await page.goto(`/admin/atelier/atelier-pages/${id}?locale=en`)
  await page.getByLabel(/Actions for Secret/).click()
  await page.getByRole('button', { name: 'Hide' }).click()
  await expect(page.locator('.atelier-row').nth(1)).toHaveAttribute('data-hidden', '')
  await expect(page.locator('.atelier-row').nth(1)).toContainText('Hidden')
  await expect(page.locator('.atelier-save')).toHaveText('Saved')
  await page.getByRole('button', { name: 'Publish' }).click()
  await expect(page.locator('.atelier-badge')).toHaveText('Published')

  const doc = (await (await page.request.get(`/api/atelier-pages/${id}?depth=0&locale=en`)).json()) as { path: string }
  const html = await (await page.request.get(doc.path)).text()
  expect(html).toContain('Shown ')
  expect(html).not.toContain('Secret ')
})
