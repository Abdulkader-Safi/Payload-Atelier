import type { Payload } from 'payload'

import config from '@payload-config'
import { getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import type { SpikePage } from '../payload-types.js'

// M0 spike 3: run once per adapter (DATABASE_URL picks it, see dev/db.ts).
let payload: Payload
const run = Date.now().toString(36)
const slug = (s: string) => `${s}-${run}`
// only spike rows have headings and items; TS infers the type guard
const rows = (d: { sections?: SpikePage['sections'] }) => (d.sections || []).filter((s) => s.blockType === 'spike')

beforeAll(async () => {
  payload = await getPayload({ config })
})

afterAll(async () => {
  await payload.destroy()
})

describe(`adapters (${process.env.DATABASE_URL || 'sqlite'})`, () => {
  test('a localized slug is unique per locale', async () => {
    const a = await payload.create({ collection: 'spike-pages', data: { slug: slug('about') }, locale: 'en' })

    // same slug, same locale: rejected
    await expect(
      payload.create({ collection: 'spike-pages', data: { slug: slug('about') }, locale: 'en' }),
    ).rejects.toThrow(/slug/i)

    // same slug in another locale: allowed, on another doc and on the same doc
    const b = await payload.create({ collection: 'spike-pages', data: { slug: slug('other') }, locale: 'en' })
    await payload.update({ id: b.id, collection: 'spike-pages', data: { slug: slug('about') }, locale: 'ar' })
    await payload.update({ id: a.id, collection: 'spike-pages', data: { slug: slug('about-ar') }, locale: 'ar' })

    // several docs with no Arabic slug at all must not collide on the empty value
    await payload.create({ collection: 'spike-pages', data: { slug: slug('x1') }, locale: 'en' })
    await payload.create({ collection: 'spike-pages', data: { slug: slug('x2') }, locale: 'en' })

    // and same slug, same locale through update: rejected
    await expect(
      payload.update({ id: b.id, collection: 'spike-pages', data: { slug: slug('about') }, locale: 'en' }),
    ).rejects.toThrow(/slug/i)
  })

  test('localized fields inside a non-localized blocks field save per locale, with fallback', async () => {
    const doc = await payload.create({
      collection: 'spike-pages',
      data: {
        slug: slug('blocks'),
        sections: [
          { blockType: 'spike', heading: 'Hello', items: [{ label: 'one' }] },
          { blockType: 'spike', heading: 'Second' },
        ],
      },
      locale: 'en',
    })
    const en = doc.sections!

    // write Arabic into the same rows: same ids, same order
    await payload.update({
      id: doc.id,
      collection: 'spike-pages',
      data: {
        sections: [
          { id: en[0].id, blockType: 'spike', heading: 'مرحبا', items: [{ label: 'واحد' }, { label: 'اثنان' }] },
          { id: en[1].id, blockType: 'spike' },
        ],
      },
      locale: 'ar',
    })

    const readEn = await payload.findByID({ id: doc.id, collection: 'spike-pages', locale: 'en' })
    const readAr = await payload.findByID({ id: doc.id, collection: 'spike-pages', locale: 'ar' })
    const readArNoFallback = await payload.findByID({
      id: doc.id,
      collection: 'spike-pages',
      fallbackLocale: false,
      locale: 'ar',
    })

    // English untouched
    expect(rows(readEn).map((s) => s.heading)).toEqual(['Hello', 'Second'])
    expect(rows(readEn)[0].items!.map((i) => i.label)).toEqual(['one'])
    // Arabic saved per locale, one shared order
    expect(readAr.sections!.map((s) => s.id)).toEqual(en.map((s) => s.id))
    expect(rows(readAr)[0].heading).toBe('مرحبا')
    expect(rows(readAr)[0].items!.map((i) => i.label)).toEqual(['واحد', 'اثنان'])
    // untranslated field falls back to English, and is empty without fallback
    expect(rows(readAr)[1].heading).toBe('Second')
    expect(rows(readArNoFallback)[1].heading ?? null).toBeNull()

    // reordering in one locale reorders every locale
    await payload.update({
      id: doc.id,
      collection: 'spike-pages',
      data: { sections: [readEn.sections![1], readEn.sections![0]] },
      locale: 'en',
    })
    const after = await payload.findByID({ id: doc.id, collection: 'spike-pages', locale: 'ar' })
    expect(rows(after).map((s) => s.heading)).toEqual(['Second', 'مرحبا'])
  })
})

describe(`versions (${process.env.DATABASE_URL || 'sqlite'})`, () => {
  const count = async (parent: number | string) =>
    (await payload.countVersions({ collection: 'spike-pages', where: { parent: { equals: parent } } })).totalDocs

  test('100 autosaves keep one draft row; maxPerDoc counts every version', async () => {
    const doc = await payload.create({ collection: 'spike-pages', data: { slug: slug('versions'), title: 'v0' }, draft: true, locale: 'en' })
    const rows: Record<string, number> = { afterCreate: await count(doc.id) }

    for (let i = 1; i <= 100; i++) {
      await payload.update({ id: doc.id, autosave: true, collection: 'spike-pages', data: { title: `auto ${i}` }, draft: true, locale: 'en' })
    }
    rows.after100Autosaves = await count(doc.id)

    // publish, then more autosaves: a new draft row starts after the published one
    await payload.update({ id: doc.id, collection: 'spike-pages', data: { _status: 'published', title: 'live 1' }, locale: 'en' })
    rows.afterPublish = await count(doc.id)
    for (let i = 1; i <= 10; i++) {
      await payload.update({ id: doc.id, autosave: true, collection: 'spike-pages', data: { title: `auto b${i}` }, draft: true, locale: 'en' })
    }
    rows.afterMoreAutosaves = await count(doc.id)

    // 30 publish + autosave cycles: does maxPerDoc (20) cap the total, published and drafts alike?
    for (let i = 2; i <= 31; i++) {
      await payload.update({ id: doc.id, collection: 'spike-pages', data: { _status: 'published', title: `live ${i}` }, locale: 'en' })
      await payload.update({ id: doc.id, autosave: true, collection: 'spike-pages', data: { title: `draft ${i}` }, draft: true, locale: 'en' })
    }
    rows.after30Cycles = await count(doc.id)
    const kept = await payload.findVersions({ collection: 'spike-pages', limit: 100, where: { parent: { equals: doc.id } } })
    rows.keptPublished = kept.docs.filter((v) => v.version._status === 'published').length
    rows.keptDrafts = kept.docs.filter((v) => v.version._status === 'draft').length

    // the published doc is still the last publish, and the draft is the latest autosave
    const live = await payload.findByID({ id: doc.id, collection: 'spike-pages', locale: 'en' })
    const draft = await payload.findByID({ id: doc.id, collection: 'spike-pages', draft: true, locale: 'en' })

    console.log(`VERSIONS ${JSON.stringify(rows)} live=${live.title} draft=${draft.title}`)
    expect(rows.after100Autosaves).toBeLessThanOrEqual(2)
    expect(rows.after30Cycles).toBeLessThanOrEqual(20)
    expect(live.title).toBe('live 31')
    expect(draft.title).toBe('draft 31')
  }, 60_000) // 100 sequential writes take about 26 s on Postgres
})

describe(`block filter (${process.env.DATABASE_URL || 'sqlite'})`, () => {
  test('filterOptions limits blocks per page type on save', async () => {
    // save path: a post may not hold a quote block, a page may
    await expect(
      payload.create({
        collection: 'spike-pages',
        data: { slug: slug('post-quote'), pageType: 'post', sections: [{ blockType: 'spikeQuote', quote: 'no' }] },
        locale: 'en',
      }),
    ).rejects.toThrow(/sections/i)
    const page = await payload.create({
      collection: 'spike-pages',
      data: { slug: slug('page-quote'), pageType: 'page', sections: [{ blockType: 'spikeQuote', quote: 'yes' }] },
      locale: 'en',
    })
    expect(page.sections![0].blockType).toBe('spikeQuote')

    // switching an existing page to post with a quote in it is rejected too
    await expect(
      payload.update({ id: page.id, collection: 'spike-pages', data: { pageType: 'post' }, locale: 'en' }),
    ).rejects.toThrow(/sections/i)
  })
})
