import { type APIRequestContext, expect, test } from '@playwright/test'

import { devUser } from '../helpers/credentials.js'

// Head tags and the sitemap (FR-SEO-01 to FR-SEO-04).
const run = Date.now().toString(36)

const publishBilingual = async (request: APIRequestContext, en: object, ar: object) => {
  expect((await request.post('/api/users/login', { data: devUser })).ok()).toBe(true)
  const created = await request.post('/api/atelier-pages?locale=en&draft=true', {
    data: { sections: [{ blockType: 'hero', heading: 'SEO' }], ...en },
  })
  expect(created.status(), await created.text()).toBe(201)
  const { id } = ((await created.json()) as { doc: { id: number | string } }).doc
  const patched = await request.patch(`/api/atelier-pages/${id}?locale=ar&draft=true`, { data: ar })
  expect(patched.ok(), await patched.text()).toBe(true)
  expect((await request.post('/api/atelier/publish', { data: { pageId: id } })).ok()).toBe(true)
  return id
}

// Next streams metadata into the body for browsers when it isn't ready in time, and keeps it in
// <head> for crawlers that need it there (Bingbot, Twitterbot...). Check what a crawler gets.
const CRAWLER = 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)'

const head = async (request: APIRequestContext, path: string) => {
  const res = await request.get(path, { headers: { 'User-Agent': CRAWLER } })
  expect(res.status(), path).toBe(200)
  const html = await res.text()
  return html.slice(0, html.indexOf('</head>'))
}

test('a bilingual page has title, description, canonical, hreflang, Open Graph and Twitter tags', async ({ baseURL, request }) => {
  await publishBilingual(
    request,
    { slug: `seo-${run}`, seo: { metaDescription: 'English description', metaTitle: 'English meta title' }, title: 'English title' },
    { slug: `seo-ar-${run}`, seo: { metaDescription: 'وصف عربي' }, title: 'عنوان عربي' },
  )
  const en = await head(request, `/seo-${run}`)
  const enUrl = `${baseURL}/seo-${run}`
  const arUrl = `${baseURL}/ar/${encodeURIComponent(`seo-ar-${run}`)}`.replace(/%2D/g, '-')
  expect(en).toContain('<title>English meta title</title>')
  expect(en).toContain('<meta name="description" content="English description"/>')
  expect(en).toContain(`<link rel="canonical" href="${enUrl}"/>`)
  expect(en).toContain(`<link rel="alternate" hrefLang="en" href="${enUrl}"/>`)
  expect(en).toContain(`<link rel="alternate" hrefLang="ar" href="${arUrl}"/>`)
  expect(en).toContain(`<link rel="alternate" hrefLang="x-default" href="${enUrl}"/>`)
  expect(en).toContain('<meta property="og:title" content="English meta title"/>')
  expect(en).toContain(`<meta property="og:url" content="${enUrl}"/>`)
  expect(en).toContain('<meta name="twitter:card" content="summary"/>')
  expect(en).toContain('<meta name="twitter:title" content="English meta title"/>')
  expect(en).not.toContain('name="robots"')

  // no meta title in Arabic: the page title is used (FR-SEO-03)
  const ar = await head(request, `/ar/seo-ar-${run}`)
  expect(ar).toContain('<title>عنوان عربي</title>')
  expect(ar).toContain('<meta name="description" content="وصف عربي"/>')
  expect(ar).toContain(`<link rel="canonical" href="${arUrl}"/>`)
})

test('noindex on Arabic only: Arabic gets a robots tag and leaves the sitemap, English stays (FR-SEO-04)', async ({ request }) => {
  await publishBilingual(request, { slug: `idx-${run}`, title: 'Indexed' }, { slug: `noidx-${run}`, seo: { noindex: true }, title: 'غير مفهرس' })
  expect(await head(request, `/ar/noidx-${run}`)).toContain('<meta name="robots" content="noindex, follow"/>')
  expect(await head(request, `/idx-${run}`)).not.toContain('name="robots"')
  const sitemap = await (await request.get('/sitemap.xml')).text()
  expect(sitemap).toContain(`/idx-${run}</loc>`)
  expect(sitemap).not.toContain(`noidx-${run}`)
})

test('the canonical field overrides the page URL', async ({ request }) => {
  await publishBilingual(request, { slug: `canon-${run}`, seo: { canonical: 'https://example.com/elsewhere' }, title: 'Canonical' }, { slug: `canon-ar-${run}`, title: 'قانوني' })
  expect(await head(request, `/canon-${run}`)).toContain('<link rel="canonical" href="https://example.com/elsewhere"/>')
})

test('page settings have Content and SEO & AIO tabs, and no sections field (FR-SEO-01)', async ({ page }) => {
  expect((await page.request.post('/api/users/login', { data: devUser })).ok()).toBe(true)
  const res = await page.request.post('/api/atelier-pages?locale=en', { data: { sections: [{ blockType: 'hero', heading: 'Tabs' }], title: `Tabs ${run}` } })
  const { id } = ((await res.json()) as { doc: { id: number | string } }).doc
  await page.goto(`/admin/collections/atelier-pages/${id}?locale=en`)
  await expect(page.getByRole('button', { name: 'Content' })).toBeVisible()
  await expect(page.locator('#field-title')).toBeVisible()
  // a hidden field keeps only a hidden input, so its rows can't be edited here
  await expect(page.locator('#field-sections')).toBeHidden()
  await expect(page.getByText('Add Section')).toHaveCount(0)
  await page.getByRole('button', { name: 'SEO & AIO' }).click()
  await page.locator('#field-seo__metaTitle').fill('Typed meta title')
  // autosave writes the draft; the sections, absent from this screen, survive it
  const draft = async () => (await (await page.request.get(`/api/atelier-pages/${id}?locale=en&draft=true`)).json()) as { sections: unknown[]; seo?: { metaTitle?: string } }
  await expect.poll(async () => (await draft()).seo?.metaTitle, { timeout: 10_000 }).toBe('Typed meta title')
  expect((await draft()).sections).toHaveLength(1)
})

test('the AI summary stands in for an empty meta description (FR-AIO-03)', async ({ request }) => {
  await publishBilingual(
    request,
    { slug: `sum-${run}`, seo: { aiSummary: 'A dental clinic in Dubai offering checkups.' }, title: 'Summary' },
    { slug: `sum-ar-${run}`, seo: { aiSummary: 'ملخص', metaDescription: 'وصف' }, title: 'ملخص' },
  )
  expect(await head(request, `/sum-${run}`)).toContain('<meta name="description" content="A dental clinic in Dubai offering checkups."/>')
  // a meta description of its own wins
  expect(await head(request, `/ar/sum-ar-${run}`)).toContain('<meta name="description" content="وصف"/>')
})

test('blocking AI crawlers in Site details adds robots.txt groups (FR-AIO-02)', async ({ request }) => {
  expect((await request.post('/api/users/login', { data: devUser })).ok()).toBe(true)
  const set = (aiCrawlers: object) => request.post('/api/globals/atelier-site?locale=en', { data: { name: 'Dev site', aiCrawlers } })
  try {
    expect((await set({ blocked: ['GPTBot', 'ClaudeBot'], mode: 'block' })).ok()).toBe(true)
    const robots = await (await request.get('/robots.txt')).text()
    expect(robots).toContain('User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /*atelier-preview=\n')
    expect(robots).toContain('User-agent: GPTBot\nDisallow: /')
    expect(robots).toContain('User-agent: ClaudeBot\nDisallow: /')
    expect(robots).not.toContain('PerplexityBot')
    expect(robots).toMatch(/Sitemap: http:\/\/localhost:3000\/sitemap\.xml/)
  } finally {
    await set({ blocked: [], mode: 'allow' })
  }
  expect(await (await request.get('/robots.txt')).text()).not.toContain('GPTBot')
})

test('llms.txt lists published, indexable pages with their summaries, per locale (FR-AIO-01, FR-AIO-02)', async ({ baseURL, request }) => {
  await publishBilingual(
    request,
    { slug: `llm-${run}`, seo: { aiSummary: 'What the clinic offers.' }, title: `Listed ${run}` },
    { slug: `llm-ar-${run}`, seo: { aiSummary: 'ما تقدمه العيادة.' }, title: `مدرجة ${run}` },
  )
  await publishBilingual(request, { slug: `llm-out-${run}`, seo: { aiExclude: true }, title: `Opted out ${run}` }, { slug: `llm-out-ar-${run}`, title: 'خارج' })
  await publishBilingual(request, { slug: `llm-noidx-${run}`, seo: { noindex: true }, title: `Noindex ${run}` }, { slug: `llm-noidx-ar-${run}`, title: 'غير' })
  // a draft only
  const draft = await request.post('/api/atelier-pages?locale=en&draft=true', { data: { slug: `llm-draft-${run}`, title: `Draft ${run}` } })
  expect(draft.ok()).toBe(true)

  const res = await request.get('/llms.txt')
  expect(res.headers()['content-type']).toContain('text/plain')
  const txt = await res.text()
  expect(txt).toMatch(/^# /)
  expect(txt).toContain(`- [Listed ${run}](${baseURL}/llm-${run}): What the clinic offers.`)
  expect(txt).toContain(`(${baseURL}/ar/llm-ar-${run}): ما تقدمه العيادة.`)
  expect(txt).toMatch(/## English[\s\S]*## العربية/)
  expect(txt).not.toContain(`Opted out ${run}`)
  expect(txt).not.toContain(`Noindex ${run}`)
  expect(txt).not.toContain(`Draft ${run}`)
})

test('the sitemap has alternates, lastmod, host sources once, and a stylesheet (FR-SITE-01, FR-SITE-02, FR-SITE-06)', async ({ baseURL, request }) => {
  await publishBilingual(request, { slug: `map-${run}`, title: 'Mapped' }, { slug: `map-ar-${run}`, title: 'خريطة' })
  const res = await request.get('/sitemap.xml')
  expect(res.headers()['content-type']).toContain('application/xml')
  const xmlText = await res.text()
  expect(xmlText).toContain('<?xml-stylesheet type="text/xsl" href="/sitemap.xml?xsl"?>')
  const entry = xmlText.split('<url>').find((u) => u.includes(`<loc>${baseURL}/map-${run}</loc>`))!
  expect(entry).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}T/)
  expect(entry).toContain(`<xhtml:link rel="alternate" hreflang="en" href="${baseURL}/map-${run}"/>`)
  expect(entry).toContain(`<xhtml:link rel="alternate" hreflang="ar" href="${baseURL}/ar/map-ar-${run}"/>`)
  expect(xmlText.split(`<loc>${baseURL}/blog/hello</loc>`)).toHaveLength(2)
  expect((await request.get('/sitemap.xml?xsl')).headers()['content-type']).toContain('text/xsl')
})

test('the sitemap opens as a readable table in a browser (FR-SITE-06)', async ({ page }) => {
  await page.goto('/sitemap.xml')
  await expect(page.locator('table')).toBeVisible()
  await expect(page.locator('table')).toContainText('/blog/hello')
})

const graphOf = async (request: APIRequestContext, path: string) => {
  const html = await (await request.get(path)).text()
  const scripts = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)]
  expect(scripts, 'one JSON-LD graph per page').toHaveLength(1)
  return JSON.parse(scripts[0][1]) as { '@context': string; '@graph': Record<string, any>[] }
}

test('a published page has one JSON-LD graph: organization, website and page (FR-SCHEMA-01, FR-SCHEMA-02, FR-AIO-03)', async ({ baseURL, request }) => {
  expect((await request.post('/api/users/login', { data: devUser })).ok()).toBe(true)
  expect((await request.post('/api/globals/atelier-site?locale=en', { data: { name: 'Dev Clinic', type: 'MedicalBusiness', telephone: '+965 1234' } })).ok()).toBe(true)
  await publishBilingual(request, { slug: `ld-${run}`, seo: { aiSummary: 'Physio in Kuwait City.' }, title: `Graph ${run}` }, { slug: `ld-ar-${run}`, title: 'رسم' })
  const graph = await graphOf(request, `/ld-${run}`)
  expect(graph['@context']).toBe('https://schema.org')
  const byType = (t: string) => graph['@graph'].find((n) => n['@type'] === t)!
  expect(byType('MedicalBusiness')).toMatchObject({ name: 'Dev Clinic', '@id': `${baseURL}/#organization`, telephone: '+965 1234' })
  expect(byType('WebSite')).toMatchObject({ inLanguage: 'en', publisher: { '@id': `${baseURL}/#organization` } })
  expect(byType('WebPage')).toMatchObject({
    name: `Graph ${run}`,
    '@id': `${baseURL}/ld-${run}#webpage`,
    description: 'Physio in Kuwait City.',
    isPartOf: { '@id': `${baseURL}/#website` },
    url: `${baseURL}/ld-${run}`,
  })
  // the Arabic page speaks Arabic
  const ar = await graphOf(request, `/ar/ld-ar-${run}`)
  expect(ar['@graph'].find((n) => n['@type'] === 'WebPage')!.inLanguage).toBe('ar')
})

test('two FAQ blocks merge into one FAQPage; hidden blocks add nothing (FR-SCHEMA-04, FR-BLOCK-08)', async ({ request }) => {
  const faqs = (q: string) => ({ blockType: 'faq', items: [{ answer: `${q} answer`, question: `${q}?` }] })
  await publishBilingual(
    request,
    { slug: `faq-${run}`, sections: [faqs('One'), faqs('Two'), { ...faqs('Hidden'), hidden: true }, { blockType: 'faq', items: [{ question: 'No answer?' }] }], title: 'FAQ' },
    { slug: `faq-ar-${run}`, title: 'أسئلة' },
  )
  const pages = (await graphOf(request, `/faq-${run}`))['@graph'].filter((n) => n['@type'] === 'FAQPage')
  expect(pages).toHaveLength(1)
  expect(pages[0].mainEntity.map((q: { name: string }) => q.name)).toEqual(['One?', 'Two?'])
  expect(pages[0].mainEntity[0].acceptedAnswer).toEqual({ '@type': 'Answer', text: 'One answer' })
})

test('picking "Service" shows only service fields and adds a Service node through mainEntity (FR-SCHEMA-03)', async ({ baseURL, page }) => {
  const id = await publishBilingual(page.request, { slug: `svc-${run}`, title: `Sports physio ${run}` }, { slug: `svc-ar-${run}`, title: 'علاج' })
  await page.goto(`/admin/collections/atelier-pages/${id}?locale=en`)
  await page.getByRole('button', { name: 'SEO & AIO' }).click()
  await expect(page.locator('#field-structuredData__data__serviceType')).toHaveCount(0)
  await page.locator('#field-structuredData__type').click()
  await page.getByRole('option', { name: 'Service', exact: true }).click()
  await expect(page.locator('#field-structuredData__data__serviceType')).toBeVisible()
  await expect(page.locator('#field-structuredData__data__sku')).toHaveCount(0)
  await expect(page.locator('#field-structuredData__data__author')).toHaveCount(0)
  await page.locator('#field-structuredData__data__serviceType').fill('Physiotherapy')
  const draft = async () => (await (await page.request.get(`/api/atelier-pages/${id}?locale=en&draft=true`)).json()) as { structuredData?: { data?: { serviceType?: string } } }
  await expect.poll(async () => (await draft()).structuredData?.data?.serviceType, { timeout: 10_000 }).toBe('Physiotherapy')
  expect((await page.request.post('/api/atelier/publish', { data: { pageId: id } })).ok()).toBe(true)

  const url = `${baseURL}/svc-${run}`
  const nodes = (await graphOf(page.request, `/svc-${run}`))['@graph']
  // the name comes from the page title, never asked twice
  expect(nodes.find((n) => n['@type'] === 'Service')).toMatchObject({ name: `Sports physio ${run}`, '@id': `${url}#mainentity`, provider: { '@id': `${baseURL}/#organization` }, serviceType: 'Physiotherapy' })
  expect(nodes.find((n) => n['@type'] === 'WebPage')!.mainEntity).toEqual({ '@id': `${url}#mainentity` })
})

test('a typed FAQ wins over the FAQ blocks, and custom breadcrumbs are per locale (FR-SCHEMA-05)', async ({ baseURL, request }) => {
  await publishBilingual(
    request,
    {
      slug: `tfaq-${run}`,
      sections: [{ blockType: 'faq', items: [{ answer: 'Block answer', question: 'Same?' }] }],
      structuredData: { breadcrumbs: { items: [{ label: 'Home', url: '/' }, { label: 'Typed FAQ' }], mode: 'custom' }, faq: [{ answer: 'Typed answer', question: 'Same?' }] },
      title: 'Typed FAQ',
    },
    { slug: `tfaq-ar-${run}`, structuredData: { breadcrumbs: { items: [{ label: 'الرئيسية', url: '/ar' }] } }, title: 'أسئلة' },
  )
  const nodes = (await graphOf(request, `/tfaq-${run}`))['@graph']
  const faq = nodes.filter((n) => n['@type'] === 'FAQPage')
  expect(faq).toHaveLength(1)
  expect(faq[0].mainEntity).toEqual([{ name: 'Same?', '@type': 'Question', acceptedAnswer: { '@type': 'Answer', text: 'Typed answer' } }])
  expect(nodes.find((n) => n['@type'] === 'BreadcrumbList')!.itemListElement).toEqual([
    { name: 'Home', '@type': 'ListItem', item: `${baseURL}/`, position: 1 },
    { name: 'Typed FAQ', '@type': 'ListItem', item: `${baseURL}/tfaq-${run}`, position: 2 },
  ])
  const ar = (await graphOf(request, `/ar/tfaq-ar-${run}`))['@graph']
  expect(ar.find((n) => n['@type'] === 'BreadcrumbList')!.itemListElement).toEqual([{ name: 'الرئيسية', '@type': 'ListItem', item: `${baseURL}/ar`, position: 1 }])
})

test('a host route adds its own Article to the site graph (FR-SCHEMA-06)', async ({ baseURL, request }) => {
  const nodes = (await graphOf(request, '/blog/hello'))['@graph']
  const org = { '@id': `${baseURL}/#organization` }
  expect(nodes.map((n) => n['@id'])).toEqual(expect.arrayContaining([org['@id'], `${baseURL}/#website`, `${baseURL}/blog/hello#article`]))
  expect(nodes.find((n) => n['@type'] === 'Article')).toMatchObject({ author: org, headline: 'Hello', publisher: org })
})

test('/md serves a published page as Markdown, linked from its head; opted-out and draft pages are a 404 (FR-AIO-04)', async ({ baseURL, request }) => {
  await publishBilingual(
    request,
    {
      slug: `md-${run}`,
      sections: [
        { blockType: 'hero', ctaLabel: 'Book now', ctaUrl: '/book', heading: 'Move freely', subheading: 'Physio for every body.' },
        { blockType: 'faq', items: [{ answer: 'Yes.', question: 'Walk-ins?' }] },
        { blockType: 'hero', heading: 'Hidden one', hidden: true },
      ],
      seo: { aiSummary: 'A clinic in Kuwait.' },
      title: 'About us',
    },
    // no sections here: they aren't localized, so an Arabic array would replace the English rows
    { slug: `md-ar-${run}`, seo: { aiSummary: 'عيادة في الكويت.' }, title: 'من نحن' },
  )
  const res = await request.get(`/md/md-${run}`)
  expect(res.headers()['content-type']).toContain('text/markdown')
  // the FAQ block has no toMarkdown, so its text fields are used
  expect(await res.text()).toBe('# About us\n\n> A clinic in Kuwait.\n\n## Move freely\n\nPhysio for every body.\n\n[Book now](/book)\n\nWalk-ins?\n\nYes.\n')
  expect(await (await request.get(`/md/ar/md-ar-${run}`)).text()).toMatch(/^# من نحن\n\n> عيادة في الكويت\./)
  expect(await head(request, `/md-${run}`)).toContain(`<link rel="alternate" type="text/markdown" href="${baseURL}/md/md-${run}"/>`)

  await publishBilingual(request, { slug: `md-out-${run}`, seo: { aiExclude: true }, title: 'Out' }, { slug: `md-out-ar-${run}`, title: 'خارج' })
  expect((await request.get(`/md/md-out-${run}`)).status()).toBe(404)
  expect(await head(request, `/md-out-${run}`)).not.toContain('text/markdown')
  expect((await request.post('/api/atelier-pages?locale=en&draft=true', { data: { slug: `md-draft-${run}`, title: 'Draft' } })).ok()).toBe(true)
  expect((await request.get(`/md/md-draft-${run}`)).status()).toBe(404)
})
