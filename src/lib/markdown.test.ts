import type { Field } from 'payload'

import { describe, expect, it } from 'vitest'

import { defineBlock } from '../options.js'
import { fallbackMarkdown, lexicalToMarkdown, mdUrl } from './markdown.js'
import { urlField } from './safe-url.js'

const text = (t: string, format = 0) => ({ type: 'text', format, text: t })

describe('Markdown copies', () => {
  it('turns Lexical into headings, paragraphs, lists, quotes and safe links', () => {
    const md = lexicalToMarkdown({
      root: {
        children: [
          { type: 'heading', children: [text('Our care')], tag: 'h3' },
          { type: 'paragraph', children: [text('We treat '), text('sports', 1), text(' injuries.')] },
          { type: 'list', children: [{ type: 'listitem', children: [text('Knees')] }, { type: 'listitem', children: [text('Backs')] }], listType: 'bullet' },
          { type: 'quote', children: [text('Gentle.')] },
          { type: 'paragraph', children: [{ type: 'link', children: [text('Book')], fields: { url: '/book' } }, { type: 'link', children: [text('bad')], fields: { url: 'javascript:alert(1)' } }] },
        ],
      },
    })
    expect(md).toBe('### Our care\n\nWe treat **sports** injuries.\n\n- Knees\n- Backs\n\n> Gentle.\n\n[Book](/book)bad')
  })

  it('falls back to the label field and the text fields, skipping addresses', () => {
    const block = defineBlock({
      slug: 'card',
      component: () => null,
      fields: [{ name: 'title', type: 'text' }, { name: 'body', type: 'textarea' }, urlField({ name: 'link' }), { name: 'items', type: 'array', fields: [{ name: 'label', type: 'text' }] }] as Field[],
      label: 'Card',
      labelField: 'title',
    })
    expect(fallbackMarkdown(block, { body: 'Line *one*', items: [{ label: 'A' }, { label: 'B' }], link: 'https://x.test', title: 'Card' })).toBe('## Card\n\nLine \\*one\\*\n\nA\n\nB')
  })

  it('encodes link destinations so a URL cannot close the link and start another', async () => {
    const { cta } = await import('../blocks/cta.js')
    const md = cta.toMarkdown!({ data: { ctaLabel: 'Go', ctaUrl: '/a) [x](https://evil.test' }, locale: 'en' })
    expect(md).toBe('[Go](/a%29%20[x]%28https://evil.test)')
    expect(mdUrl('/ok/path?q=1#top')).toBe('/ok/path?q=1#top')
  })
})
