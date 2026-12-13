import type { Payload } from 'payload'

import { readdirSync, readFileSync } from 'fs'
import { getPayload } from 'payload'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import config from '../../dev/payload.config.js'
import { RenderBlocks } from '../../src/rsc/RenderBlocks.js'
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

const html = async (sections: unknown[], editing = false) =>
  renderToStaticMarkup(await RenderBlocks({ config: payload.config, editing, locale: 'en', sections: sections as never }))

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
    await payload.create({ collection, data: { title: `Draft only ${run}` }, draft: true, locale: 'en' })
    expect(await resolvePage({ payload, segments: [`draft-only-${run}`] })).toBeNull()
    expect(await resolvePage({ draft: true, payload, segments: [`draft-only-${run}`] })).toMatchObject({ kind: 'page' })
    expect(await resolvePage({ payload, segments: ['no', 'such', 'page'] })).toBeNull()
  })

  test('serves the last published version, not the draft (FR-PUB-01)', async () => {
    const page = await payload.create({ collection, data: { _status: 'published', sections: [{ blockType: 'note', heading: 'Old' }], title: `Live ${run}` }, locale: 'en' })
    await payload.update({ id: page.id, collection, data: { sections: [{ blockType: 'note', heading: 'New' }] }, draft: true, locale: 'en' })
    const live = await resolvePage({ payload, segments: [`live-${run}`] })
    expect((live as { page: { sections: { heading: string }[] } }).page.sections[0].heading).toBe('Old')
  })
})

describe('RenderBlocks', () => {
  test('applies shared controls and token references to the root (FR-BLOCK-05, FR-TOKEN-03)', async () => {
    const out = await html([{ id: 'a', background: 'color.primary', blockType: 'note', heading: 'Hi', padding: 'loose' }])
    expect(out).toContain('data-atelier-block="a"')
    expect(out).toContain('background-color:var(--atelier-color-primary)')
    expect(out).toContain('padding-block:var(--atelier-space-section)')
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
