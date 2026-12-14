import type { Payload } from 'payload'

import { getPayload } from 'payload'
import { prerender } from 'react-dom/static'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import config from '../../dev/payload.config.js'
import { defaultBlocks } from '../../src/index.js'
import { RenderBlocks } from '../../src/rsc/RenderBlocks.js'

let payload: Payload
const collection = 'atelier-pages'
// a 1x1 PNG
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64')

beforeAll(async () => {
  payload = await getPayload({ config })
})

afterAll(async () => {
  await payload.destroy()
})

const html = async (sections: unknown[], locale = 'en') => {
  const { prelude } = await prerender(await RenderBlocks({ config: payload.config, locale, sections: sections as never }))
  return (await new Response(prelude).text()).replace(/<!--.*?-->/g, '')
}

const photo = { alt: 'ignored', height: 600, url: '/media/team.png', width: 800 }

describe('bundled blocks (FR-LIB-01, FR-LIB-07)', () => {
  test('every bundled block renders from its defaults', async () => {
    for (const block of defaultBlocks) {
      const out = await html([{ id: `b-${block.slug}`, blockType: block.slug, ...block.defaults }])
      expect(out, block.slug).toContain(`data-atelier-block="b-${block.slug}"`)
    }
  })

  test('content blocks render their text, links and images', async () => {
    const out = await html([
      { blockType: 'features', columns: '4', heading: 'Why us', items: [{ body: 'Fast.', icon: '⚡', title: 'Speed' }] },
      { blockType: 'logoWall', heading: 'Trusted by', logos: [{ name: 'Acme', image: photo, url: 'https://acme.test' }, { name: 'Bad', image: photo, url: 'javascript:alert(1)' }] },
      { blockType: 'testimonials', items: [{ name: 'Rana', avatar: photo, quote: 'Great work.', role: 'CEO' }] },
      { blockType: 'cta', ctaLabel: 'Book a call', ctaUrl: '/contact', heading: 'Ready?' },
      { blockType: 'faq', items: [{ answer: 'Weeks.', question: 'How long?' }] },
      { alt: 'The team at work', blockType: 'image', caption: 'Our studio', image: photo, width: 'wide' },
      { blockType: 'gallery', images: [{ alt: 'Desk', image: photo }, { alt: 'No image' }] },
    ])
    expect(out).toContain('lg:grid-cols-4')
    expect(out).toContain('<h3 class="font-medium">Speed</h3>')
    expect(out).toContain('<a href="https://acme.test" rel="noopener"><img alt="Acme"')
    // an unsafe link keeps the logo but drops the link
    expect(out).not.toContain('javascript:')
    expect(out).toContain('alt="Bad"')
    expect(out).toContain('<q>Great work.</q>')
    expect(out).toContain('href="/contact"')
    expect(out).toContain('<summary')
    expect(out).toContain('alt="The team at work"')
    expect(out).toContain('max-w-5xl')
    expect(out).toContain('<figcaption class="mt-3 text-center text-sm text-atelier-muted">Our studio</figcaption>')
    expect(out).toContain('alt="Desk"')
    expect(out).not.toContain('alt="No image"')
  })

  test('publishing an image block with no alt text in the default locale is refused', async () => {
    const file = await payload.create({ collection: 'media', data: {}, file: { name: `alt-${Date.now()}.png`, data: png, mimetype: 'image/png', size: png.length } })
    try {
      await expect(
        payload.create({ collection, data: { _status: 'published', sections: [{ blockType: 'image', image: file.id }], title: 'No alt' }, locale: 'en' }),
      ).rejects.toThrow(/alt text/i)
      // a draft saves: validation waits for publish
      const draft = await payload.create({ collection, data: { sections: [{ blockType: 'image', image: file.id }], title: 'Draft no alt' }, draft: true, locale: 'en' })
      expect(draft.id).toBeTruthy()
      const ok = await payload.create({ collection, data: { _status: 'published', sections: [{ alt: 'A dot', blockType: 'image', image: file.id }], title: 'With alt' }, locale: 'en' })
      // Arabic falls back to the English alt, so it may stay empty there
      await expect(payload.update({ id: ok.id, collection, data: { _status: 'published', title: 'مع نص بديل' }, locale: 'ar' })).resolves.toBeTruthy()
    } finally {
      await payload.delete({ id: file.id, collection: 'media' })
    }
  })
})
