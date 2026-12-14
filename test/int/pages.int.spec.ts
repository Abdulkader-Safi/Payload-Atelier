import type { Payload } from 'payload'

import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { buildConfig, getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import { note } from '../../dev/blocks/note.js'
import config from '../../dev/payload.config.js'
import { atelier } from '../../src/index.js'

let payload: Payload
const run = Date.now().toString(36)
const collection = 'atelier-pages'

type Row = { blockType: string; heading?: null | string; id?: null | string }

beforeAll(async () => {
  payload = await getPayload({ config })
  // Postgres and Mongo keep data between runs; only one home page may exist.
  await payload.delete({ collection, overrideAccess: true, where: { isHome: { equals: true } } })
})

afterAll(async () => {
  await payload.destroy()
})

describe(`atelier-pages (${process.env.DATABASE_URL || 'sqlite'})`, () => {
  test('computes a path per locale, Arabic included (FR-I18N-03)', async () => {
    const page = await payload.create({ collection, data: { title: `About ${run}` }, locale: 'en' })
    expect(page.slug).toBe(`about-${run}`)
    expect(page.path).toBe(`/about-${run}`)

    await payload.update({ id: page.id, collection, data: { slug: `من-نحن-${run}`, title: 'من نحن' }, locale: 'ar' })
    const ar = await payload.findByID({ id: page.id, collection, fallbackLocale: false, locale: 'ar' })
    const en = await payload.findByID({ id: page.id, collection, locale: 'en' })
    expect(ar.path).toBe(`/من-نحن-${run}`)
    expect(en.path).toBe(`/about-${run}`)
  })

  test('every locale shares one section order (FR-I18N-02)', async () => {
    const page = await payload.create({
      collection,
      data: {
        sections: [
          { blockType: 'note', heading: 'First' },
          { blockType: 'note', heading: 'Second' },
        ],
        title: `Order ${run}`,
      },
      locale: 'en',
    })
    const rows = page.sections as Row[]
    await payload.update({
      id: page.id,
      collection,
      data: {
        slug: `ترتيب-${run}`,
        sections: rows.map((r, i) => ({ id: r.id, blockType: 'note', heading: i ? 'الثاني' : 'الأول' })),
        title: 'ترتيب',
      },
      locale: 'ar',
    })

    // reorder in English
    await payload.update({ id: page.id, collection, data: { sections: [...rows].reverse() }, locale: 'en' })

    const ar = await payload.findByID({ id: page.id, collection, fallbackLocale: false, locale: 'ar' })
    expect((ar.sections as Row[]).map((r) => r.heading)).toEqual(['الثاني', 'الأول'])
  })

  test('a draft save leaves the published page alone (FR-PUB-01)', async () => {
    const page = await payload.create({
      collection,
      data: { _status: 'published', sections: [{ blockType: 'note', heading: 'Live' }], title: `Draft ${run}` },
      locale: 'en',
    })
    await payload.update({
      id: page.id,
      collection,
      data: { sections: [{ blockType: 'note', heading: 'Edited' }] },
      draft: true,
      locale: 'en',
    })

    const published = await payload.findByID({ id: page.id, collection, locale: 'en' })
    const draft = await payload.findByID({ id: page.id, collection, draft: true, locale: 'en' })
    expect((published.sections as Row[])[0].heading).toBe('Live')
    expect((draft.sections as Row[])[0].heading).toBe('Edited')
  })

  test('visitors never read a page that was never published (FR-PUB-03)', async () => {
    const page = await payload.create({ collection, data: { title: `Hidden ${run}` }, draft: true, locale: 'en' })
    const { docs } = await payload.find({ collection, overrideAccess: false, where: { id: { equals: page.id } } })
    expect(docs).toHaveLength(0)
  })

  test('allows one home page, with path /', async () => {
    const home = await payload.create({ collection, data: { isHome: true, title: `Home ${run}` }, locale: 'en' })
    expect(home.path).toBe('/')
    await expect(
      payload.create({ collection, data: { isHome: true, title: `Home two ${run}` }, locale: 'en' }),
    ).rejects.toMatchObject({ data: { errors: [{ message: expect.stringMatching(/already the home page/), path: 'isHome' }] } })
    // the existing home page can still be saved
    await payload.update({ id: home.id, collection, data: { title: `Home ${run}!` }, locale: 'en' })
  })
  test('a duplicate slug in the same locale names the page that has it (FR-SEO-05)', async () => {
    const first = await payload.create({ collection: 'atelier-pages', data: { slug: `taken-${run}`, title: `Owner ${run}` }, locale: 'en' })
    await expect(
      payload.create({ collection: 'atelier-pages', data: { slug: `taken-${run}`, title: 'Second' }, locale: 'en' }),
    ).rejects.toMatchObject({ data: { errors: [{ message: `"Owner ${run}" already uses the slug "taken-${run}"`, path: 'slug' }] } })
    // the same slug in another locale is fine
    await payload.update({ id: first.id, collection: 'atelier-pages', data: { slug: `taken-${run}`, title: 'مالك' }, locale: 'ar' })
    const other = await payload.create({ collection: 'atelier-pages', data: { slug: `free-${run}`, title: 'Other' }, locale: 'en' })
    await expect(payload.update({ id: other.id, collection: 'atelier-pages', data: { slug: `taken-${run}` }, locale: 'ar' })).rejects.toMatchObject({ data: { errors: [{ path: 'slug' }] } })
  })
})

describe('plugin config', () => {
  const fieldsFor = async (enabled: boolean) => {
    const built = await buildConfig({
      db: sqliteAdapter({ client: { url: 'file::memory:' } }),
      plugins: [atelier({ blocks: [note], enabled })],
      secret: 'test',
      // the generator Payload spawns on init never exits
      typescript: { autoGenerate: false },
    })
    return JSON.stringify(built.collections.find((c) => c.slug === collection)?.fields)
  }

  test('enabled: false keeps the same collection and fields (FR-INSTALL-05)', async () => {
    const on = await fieldsFor(true)
    expect(on).toContain('sections')
    expect(await fieldsFor(false)).toBe(on)
  })

  test('works with no localization config (FR-I18N-01)', async () => {
    const single = await getPayload({
      config: buildConfig({
        db: sqliteAdapter({ client: { url: 'file::memory:' } }),
        plugins: [atelier({ blocks: [note] })],
        secret: 'test',
        // the generator Payload spawns on init never exits
        typescript: { autoGenerate: false },
      // the generator Payload spawns on init never exits
      typescript: { autoGenerate: false },
      }),
      key: 'no-localization',
    })
    const page = await single.create({ collection, data: { sections: [{ blockType: 'note', heading: 'Hi' }], title: 'Hello world' } })
    expect(page.path).toBe('/hello-world')
    expect((page.sections as Row[])[0].heading).toBe('Hi')
    await single.destroy()
  })
})
