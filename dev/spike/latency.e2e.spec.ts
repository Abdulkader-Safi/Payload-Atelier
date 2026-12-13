import { expect, test } from '@playwright/test'

// M0 spike 2: pause-to-painted on a 12-section page, measured 10 times.
test('preview repaints within 1 s of the pause', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/admin')
  await page.fill('#field-email', 'dev@payloadcms.com')
  await page.fill('#field-password', 'test')
  await page.click('.form-submit button')
  await expect(page).toHaveTitle(/Dashboard/)

  const sections = Array.from({ length: 12 }, (_, i) => ({
    blockType: 'spike',
    heading: `Section ${i + 1}`,
    items: [{ label: 'one' }, { label: 'two' }, { label: 'three' }],
  }))
  const created = await (await page.request.post('/api/spike-pages?locale=en', { data: { sections, title: 'Latency' } })).json()
  const id = created.doc.id

  await page.goto(`/admin/spike-editor/${id}?locale=en`)
  const frame = page.frameLocator('#spike-frame')
  await expect(frame.getByRole('heading', { name: 'Section 12' })).toBeVisible()
  // warm-up: the first refresh compiles the route in next dev
  const heading = page.locator('#field-sections__0__heading')
  await heading.click()
  await heading.press('End')
  await heading.pressSequentially('w')
  await expect(frame.getByRole('heading', { name: 'Section 1w' })).toBeVisible({ timeout: 30_000 })

  const iframe = page.frames().find((f) => f.url().includes('/spike-preview/'))!
  await iframe.evaluate(() => {
    ;(window as unknown as { __marker: boolean }).__marker = true
    window.scrollTo(0, 2400)
  })
  await page.evaluate(() => (window.__atelierLatency = []))

  for (let i = 0; i < 10; i++) {
    await heading.pressSequentially(String(i), { delay: 40 })
    await expect.poll(() => page.evaluate(() => window.__atelierLatency.length), { timeout: 10_000 }).toBe(i + 1)
  }

  const samples = await page.evaluate(() => window.__atelierLatency)
  const sorted = [...samples].sort((a, b) => a - b)
  const median = sorted[Math.floor(sorted.length / 2)]
  const p90 = sorted[Math.ceil(sorted.length * 0.9) - 1]
  console.log('STEPS', JSON.stringify(await page.evaluate(() => window.__atelierSteps.map((x) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, Math.round(v)]))))))
  console.log(`LATENCY samples=${JSON.stringify(samples)} median=${median} p90=${p90} max=${sorted.at(-1)}`)

  await expect(frame.getByRole('heading', { name: 'Section 1w0123456789' })).toBeVisible()
  // no full reload (marker survives) and scroll held
  expect(await iframe.evaluate(() => (window as unknown as { __marker?: boolean }).__marker)).toBe(true)
  expect(await iframe.evaluate(() => window.scrollY)).toBe(2400)
  expect(p90).toBeLessThanOrEqual(1000)
})
