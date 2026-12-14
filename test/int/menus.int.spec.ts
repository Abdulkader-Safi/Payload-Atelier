import type { Payload } from 'payload'

import { getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import config from '../../dev/payload.config.js'
import { getMenu } from '../../src/index.js'

let payload: Payload
const run = Date.now().toString(36)
const collection = 'atelier-pages'
const slug = 'atelier-menus' as never

beforeAll(async () => {
  payload = await getPayload({ config })
})

afterAll(async () => {
  await payload.destroy()
})

describe(`menus (${process.env.DATABASE_URL || 'sqlite'})`, () => {
  test('getMenu follows page slugs per locale, drops hidden and unpublished links, keeps nesting (FR-MENU-03, FR-MENU-04)', async () => {
    const live = await payload.create({ collection, data: { slug: `services-${run}`, _status: 'published', title: 'Services' }, locale: 'en' })
    await payload.update({ id: live.id, collection, data: { slug: `خدمات-${run}`, _status: 'published', title: 'خدمات' }, locale: 'ar' })
    const draft = await payload.create({ collection, data: { slug: `soon-${run}`, title: 'Soon' }, draft: true })

    const main = [
      {
        children: [{ label: 'Email us', linkType: 'url', url: 'mailto:hi@example.com' }],
        label: 'Services',
        linkType: 'page',
        newTab: true,
        page: live.id,
      },
      { hidden: true, label: 'Secret', linkType: 'url', url: '/secret' },
      { label: 'Coming soon', linkType: 'page', page: draft.id },
    ]
    await payload.updateGlobal({ slug, data: { locations: { footer: [], main } } as never, locale: 'en' })
    // labels are per locale; the structure is shared
    const stored = (await payload.findGlobal({ slug, depth: 0, locale: 'en' })) as unknown as { locations: { main: { children: { id: string }[]; id: string }[] } }
    await payload.updateGlobal({
      slug,
      data: { locations: { main: stored.locations.main.map((item, i) => ({ ...item, children: item.children.map((c) => ({ ...c, label: 'راسلنا' })), label: ['الخدمات', 'سري', 'قريبا'][i] })) } } as never,
      locale: 'ar',
    })

    expect(await getMenu(payload, 'main', 'en')).toEqual([
      { children: [{ children: [], href: 'mailto:hi@example.com', label: 'Email us', newTab: false }], href: `/services-${run}`, label: 'Services', newTab: true },
    ])
    expect((await getMenu(payload, 'main', 'ar'))[0]).toMatchObject({ href: `/ar/خدمات-${run}`, label: 'الخدمات' })

    // renaming the page moves the link, with no menu edit
    await payload.update({ id: live.id, collection, data: { slug: `what-we-do-${run}`, _status: 'published' }, locale: 'en' })
    expect((await getMenu(payload, 'main', 'en'))[0].href).toBe(`/what-we-do-${run}`)
    expect(await getMenu(payload, 'nowhere', 'en')).toEqual([])
  })

  test('a menu URL that could run script is refused on save (FR-MENU-05)', async () => {
    await expect(
      payload.updateGlobal({ slug, data: { locations: { footer: [{ label: 'Bad', linkType: 'url', url: 'javascript:alert(1)' }] } } as never, locale: 'en' }),
    ).rejects.toThrow()
  })
})

describe('menus over REST', () => {
  test('visitors cannot read the stored menus, hidden items included (getMenu is the public view)', async () => {
    const { REST_GET } = await import('@payloadcms/next/routes')
    const res = await REST_GET(config)(new Request('http://localhost/api/globals/atelier-menus'), { params: Promise.resolve({ slug: ['globals', 'atelier-menus'] }) })
    expect(res.status).toBe(403)
  })
})
