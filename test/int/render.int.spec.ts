import type { Payload } from 'payload'

import { readdirSync, readFileSync } from 'fs'
import { getPayload } from 'payload'
import { prerender } from 'react-dom/static'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import config from '../../dev/payload.config.js'
import { responsiveField } from '../../src/lib/responsive.js'
import { defaultTokens } from '../../src/lib/tokens.js'
import { defineBlock } from '../../src/options.js'
import { RenderBlocks, sharedProps } from '../../src/rsc/RenderBlocks.js'
import { resolvePage } from '../../src/rsc/resolvePage.js'

let payload: Payload
const run = Date.now().toString(36)
const collection = 'atelier-pages'

beforeAll(async () => {
  payload = await getPayload({ config })
})

afterAll(async () => {
  await payload.destroy()
})

const html = async (sections: unknown[], editing = false) => {
  // prerender waits for nested async components, as Next's server render does
  const { prelude } = await prerender(await RenderBlocks({ config: payload.config, editing, locale: 'en', sections: sections as never }))
  return (await new Response(prelude).text()).replace(/<!--.*?-->/g, '')
}

describe(`resolvePage (${process.env.DATABASE_URL || 'sqlite'})`, () => {
  test('finds a published page per locale, falling back to the default locale (FR-RENDER-04, FR-I18N-04)', async () => {
    const page = await payload.create({
      collection,
      data: { _status: 'published', sections: [{ blockType: 'note', heading: 'English heading' }], title: `Svc ${run}` },
      locale: 'en',
    })
    await payload.update({ id: page.id, collection, data: { slug: `خدمة-${run}`, _status: 'published', title: 'خدمة' }, locale: 'ar' })

    const en = await resolvePage({ payload, segments: [`svc-${run}`] })
    expect(en).toMatchObject({ kind: 'page', locale: 'en', rtl: false })

    const ar = await resolvePage({ payload, segments: ['ar', encodeURIComponent(`خدمة-${run}`)] })
    expect(ar).toMatchObject({ kind: 'page', locale: 'ar', rtl: true })
    const sections = (ar as { page: { sections: { heading: string }[] } }).page.sections
    expect(sections[0].heading).toBe('English heading')
  })

  test('redirects /{default}/x, ignores drafts and unknown paths (FR-PUB-03)', async () => {
    expect(await resolvePage({ payload, segments: ['en', 'x'] })).toEqual({ kind: 'redirect', to: '/x' })
    // an encoded `//host` must stay a path on this site
    expect(await resolvePage({ payload, segments: ['en', '%2F%2Fevil.com'] })).toEqual({ kind: 'redirect', to: '/%2F%2Fevil.com' })
    const draft = await payload.create({ collection, data: { title: `Draft only ${run}` }, draft: true, locale: 'en' })
    expect(await resolvePage({ payload, segments: [`draft-only-${run}`] })).toBeNull()
    // the preview finds the draft by the id its token grants, with the token maker's access
    const editor = { ...(await payload.find({ collection: 'users', limit: 1 })).docs[0], collection: 'users' } as never
    expect(await resolvePage({ payload, preview: { pageId: String(draft.id), user: editor }, segments: [`draft-only-${run}`] })).toMatchObject({ kind: 'page', page: { id: draft.id } })
    expect(await resolvePage({ payload, segments: ['no', 'such', 'page'] })).toBeNull()
  })

  test('serves the last published version, not the draft (FR-PUB-01)', async () => {
    const page = await payload.create({ collection, data: { _status: 'published', sections: [{ blockType: 'note', heading: 'Old' }], title: `Live ${run}` }, locale: 'en' })
    await payload.update({ id: page.id, collection, data: { sections: [{ blockType: 'note', heading: 'New' }] }, draft: true, locale: 'en' })
    const live = await resolvePage({ payload, segments: [`live-${run}`] })
    expect((live as { page: { sections: { heading: string }[] } }).page.sections[0].heading).toBe('Old')
  })
})

test('stores an unknown layout key as the default (FR-LAYOUT-03)', async () => {
  const page = await payload.create({ collection, data: { layout: 'gone', title: `Odd layout ${run}` }, draft: true, locale: 'en' })
  expect(page.layout).toBe('site')
})

describe('RenderBlocks', () => {
  test('applies shared controls and token references to the root (FR-BLOCK-05, FR-TOKEN-03)', async () => {
    const out = await html([{ id: 'a', background: 'color.primary', blockType: 'note', heading: 'Hi', padding: 'loose' }])
    expect(out).toContain('data-atelier-block="a"')
    expect(out).toContain('background-color:var(--atelier-color-primary)')
    expect(out).toContain('padding-block:var(--atelier-space-section)')
  })

  test("writes per-device values as scoped media queries, and a block's responsive fields as custom properties (FR-RESP-02, FR-RESP-05)", () => {
    const block = defineBlock({ slug: 'r', component: () => null, fields: [responsiveField({ name: 'align', type: 'select', options: ['left', 'center'] })], label: 'R', supports: ['padding'] })
    const { css, shared } = sharedProps(block, { id: 'b1', align: { desktop: 'center', mobile: 'left' }, blockType: 'r', padding: { desktop: 'loose', tablet: 'tight' } }, defaultTokens, 'b1', { mobile: 767, tablet: 1024 })
    expect(shared).toEqual({ 'data-atelier-block': 'b1' })
    expect(css).toBe(
      '[data-atelier-block="b1"]{padding-block:var(--atelier-space-section);--atelier-align:center}' +
        '@media (max-width:1024px){[data-atelier-block="b1"]{padding-block:calc(var(--atelier-space-section) / 3)}}' +
        '@media (max-width:767px){[data-atelier-block="b1"]{--atelier-align:left}}',
    )
  })

  test('skips hidden rows publicly and keeps them in the editor', async () => {
    const rows = [{ id: 'h', blockType: 'note', heading: 'Hidden', hidden: true }]
    expect(await html(rows)).not.toContain('Hidden')
    expect(await html(rows, true)).toContain('Hidden')
  })

  test('drops unknown blocks publicly and warns in the editor (FR-BLOCK-07)', async () => {
    const rows = [{ id: 'u', blockType: 'gone' }, { id: 'n', blockType: 'note', heading: 'Still here' }]
    const pub = await html(rows)
    expect(pub).toContain('Still here')
    expect(pub).not.toContain('gone')
    expect(await html(rows, true)).toContain('Unknown block gone')
  })

  test('nests child blocks inside the parent, skipping hidden children (FR-BLOCK-10)', async () => {
    const out = await html([
      {
        id: 'c',
        blockType: 'columns',
        children: [
          { id: 'l', blockType: 'note', heading: 'Left' },
          { id: 'r', blockType: 'note', heading: 'Right' },
          { id: 'g', blockType: 'note', heading: 'Gone', hidden: true },
        ],
      },
    ])
    expect(out).toMatch(/<section data-atelier-block="c"[^>]*>.*Left.*Right.*<\/section>/s)
    expect(out).not.toContain('Gone')
  })

  test('stores child rows through the API', async () => {
    const page = await payload.create({
      collection,
      data: { sections: [{ blockType: 'columns', children: [{ blockType: 'note', heading: 'Kid' }] }], title: `Cols ${run}` },
      draft: true,
      locale: 'en',
    })
    const row = (page.sections as { children: { heading: string }[] }[])[0]
    expect(row.children[0].heading).toBe('Kid')
  })

  test('hero and rich text render, and a stored javascript: link becomes # (FR-LIB-01, NFR-03)', async () => {
    const out = await html([
      { id: 'h', align: 'center', blockType: 'hero', ctaLabel: 'Go', ctaUrl: 'javascript:alert(1)', heading: 'Big title' },
      {
        id: 't',
        blockType: 'richText',
        body: { root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Para text', version: 1 }], version: 1 }], version: 1 } },
        heading: 'Small title',
      },
    ])
    expect(out).toContain('<h1 class="mt-3 text-4xl')
    expect(out).toContain('Big title')
    expect(out).toContain('href="#"')
    expect(out).not.toContain('javascript')
    expect(out).toContain('Small title')
    expect(out).toContain('Para text')
  })

  test('refuses an unsafe link on save (NFR-03)', async () => {
    await expect(
      payload.create({
        collection,
        data: { sections: [{ blockType: 'hero', ctaUrl: ' JavaScript:alert(1)' }], title: `Bad link ${run}` },
        draft: false,
        locale: 'en',
      }),
    ).rejects.toMatchObject({ data: { errors: [{ path: expect.stringMatching(/ctaUrl/) }] } })
  })

  test('a throwing block loses its section, not the page', async () => {
    const note = payload.config.custom.atelier.registry.get('note')
    const original = note.component
    note.component = () => {
      throw new Error('boom')
    }
    try {
      expect(await html([{ id: 'x', blockType: 'note' }])).toBe('')
      expect(await html([{ id: 'x', blockType: 'note' }], true)).toContain('boom')
    } finally {
      note.component = original
    }
  })
})

test('nothing on the public render path is a client module (FR-RENDER-02)', () => {
  for (const dir of ['src/rsc', 'src/next']) {
    for (const file of readdirSync(dir)) {
      expect(readFileSync(`${dir}/${file}`, 'utf8'), `${dir}/${file}`).not.toMatch(/^['"]use client['"]/m)
    }
  }
})
