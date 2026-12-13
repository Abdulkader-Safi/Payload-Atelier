import { expect, test } from '@playwright/test'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

// M0 spike 1: edit all four field types in a custom view, in two locales, save as draft.
const dirname = path.dirname(fileURLToPath(import.meta.url))

test('custom view edits text, localized array, upload and rich text in en and ar', async ({ page }) => {
  await page.goto('/admin')
  await page.fill('#field-email', 'dev@payloadcms.com')
  await page.fill('#field-password', 'test')
  await page.click('.form-submit button')
  await expect(page).toHaveTitle(/Dashboard/)

  const api = page.request
  const media = await (
    await api.post('/api/media', {
      multipart: {
        _payload: JSON.stringify({}),
        file: { name: `pixel-${Date.now()}.png`, buffer: fs.readFileSync(path.join(dirname, 'pixel.png')), mimeType: 'image/png' },
      },
    })
  ).json()
  const created = await (
    await api.post('/api/spike-pages?locale=en', {
      data: { sections: [{ blockType: 'spike', heading: 'seed' }], title: 'Spike' },
    })
  ).json()
  const id = created.doc.id

  for (const locale of ['en', 'ar']) {
    await page.goto(`/admin/spike-editor/${id}?locale=${locale}`)
    await expect(page.locator('#spike-locale')).toHaveText(locale)

    // text
    await page.fill('#field-sections__0__heading', `heading ${locale}`)
    // localized array: add a row and fill it
    await page.locator('#field-sections__0__items').getByRole('button', { name: /add/i }).first().click()
    await page.fill('#field-sections__0__items__0__label', `item ${locale}`)
    // upload: pick the seeded image from the drawer
    // (the upload is not localized, so it is picked once, in en, and must still be there in ar)
    if (locale === 'en') {
      await page.getByRole('button', { name: /choose from existing/i }).first().click()
      await page.locator('.drawer--is-open').getByText(media.doc.filename).first().click()
      await expect(page.locator('.drawer--is-open')).toHaveCount(0)
    }
    await expect(page.getByRole('link', { name: media.doc.filename })).toBeVisible()
    // rich text
    const editor = page.locator('[data-lexical-editor="true"]').first()
    await editor.click()
    await page.keyboard.type(`body ${locale}`)
    await expect(editor).toContainText(`body ${locale}`)
    await page.waitForTimeout(1000)

    await page.getByRole('button', { name: 'Save draft' }).click()
    await expect(page.getByText(/updated successfully|saved successfully/i).first()).toBeVisible()
  }

  for (const locale of ['en', 'ar']) {
    const doc = await (await api.get(`/api/spike-pages/${id}?draft=true&depth=0&locale=${locale}&fallback-locale=none`)).json()
    const row = doc.sections[0]
    expect(row.heading).toBe(`heading ${locale}`)
    expect(row.items.map((i: { label: string }) => i.label)).toEqual([`item ${locale}`])
    expect(row.image).toBe(media.doc.id)
    expect(JSON.stringify(row.body)).toContain(`body ${locale}`)
  }
})
