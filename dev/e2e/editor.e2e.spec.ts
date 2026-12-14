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
  const res = await page.request.get(`/api/atelier-pages/${id}?depth=0`)
  expect(((await res.json()) as { sections: { heading: string }[] }).sections[0].heading).toBe('Edited heading')
})
