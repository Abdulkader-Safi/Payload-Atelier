import type { Payload } from 'payload'

import config from '@payload-config'
import { getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

// M0 spike 3: run once per adapter (DATABASE_URL picks it, see dev/db.ts).
let payload: Payload
const run = Date.now().toString(36)
const slug = (s: string) => `${s}-${run}`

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
    expect(readEn.sections!.map((s) => s.heading)).toEqual(['Hello', 'Second'])
    expect(readEn.sections![0].items!.map((i) => i.label)).toEqual(['one'])
    // Arabic saved per locale, one shared order
    expect(readAr.sections!.map((s) => s.id)).toEqual(en.map((s) => s.id))
    expect(readAr.sections![0].heading).toBe('مرحبا')
    expect(readAr.sections![0].items!.map((i) => i.label)).toEqual(['واحد', 'اثنان'])
    // untranslated field falls back to English, and is empty without fallback
    expect(readAr.sections![1].heading).toBe('Second')
    expect(readArNoFallback.sections![1].heading ?? null).toBeNull()

    // reordering in one locale reorders every locale
    await payload.update({
      id: doc.id,
      collection: 'spike-pages',
      data: { sections: [readEn.sections![1], readEn.sections![0]] },
      locale: 'en',
    })
    const after = await payload.findByID({ id: doc.id, collection: 'spike-pages', locale: 'ar' })
    expect(after.sections!.map((s) => s.heading)).toEqual(['Second', 'مرحبا'])
  })
})
