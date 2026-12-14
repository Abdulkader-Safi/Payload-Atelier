import type { Field } from 'payload'

import { describe, expect, it } from 'vitest'

import { defaultTokens, mergeTokens, tokenVar } from '../lib/tokens.js'
import { defineBlock } from '../options.js'
import { buildRegistry, toPayloadBlock, toPayloadBlocks } from './blocks.js'

const Hero = () => null

const hero = defineBlock({
  slug: 'hero',
  component: Hero,
  defaults: { align: 'left', heading: 'Welcome' },
  fields: [
    { name: 'heading', type: 'text' },
    { type: 'row', fields: [{ name: 'align', type: 'select', options: ['left', 'center'] }] },
    { name: 'items', type: 'array', fields: [{ name: 'label', type: 'text' }] },
  ],
  label: 'Hero',
  supports: ['background', 'padding'],
  translated: ['heading', 'items'],
})

const byName = (fields: Field[]): Record<string, Field> =>
  Object.fromEntries(
    fields.flatMap((f) => ('fields' in f && !('name' in f) ? Object.entries(byName(f.fields)) : 'name' in f ? [[f.name, f]] : [])),
  )

describe('toPayloadBlock', () => {
  const block = toPayloadBlock(hero, defaultTokens)
  const fields = byName(block.fields)

  it('localizes translated fields only, arrays as a whole list (FR-BLOCK-03)', () => {
    expect(fields.heading).toMatchObject({ localized: true })
    expect(fields.items).toMatchObject({ localized: true })
    expect(fields.align).not.toHaveProperty('localized')
  })

  it('applies defaults, including inside a row (FR-BLOCK-04)', () => {
    const heading = (fields.heading as { defaultValue: (a: object) => unknown }).defaultValue
    const req = (defaultLocale: string) => ({ payload: { config: { localization: { defaultLocale } } } })
    expect(heading({ locale: 'en', req: req('en') })).toBe('Welcome')
    // translated defaults stay out of other locales, so they fall back (FR-I18N-04)
    expect(heading({ locale: 'ar', req: req('en') })).toBeUndefined()
    expect(fields.align).toMatchObject({ defaultValue: 'left' })
  })

  it('adds hidden plus the supported shared controls (FR-BLOCK-05)', () => {
    expect(fields.hidden).toMatchObject({ type: 'checkbox', defaultValue: false })
    // each shared control holds a value per device (FR-RESP-01)
    expect(fields.background).toMatchObject({ type: 'group', custom: { atelierResponsive: true } })
    const devices = (f: unknown) => byName((f as { fields: Field[] }).fields)
    expect(Object.keys(devices(fields.background))).toEqual(['desktop', 'tablet', 'mobile'])
    const background = devices(fields.background).desktop as { custom: { atelierOptions: { value: string }[]; atelierToken: boolean }; hooks: { beforeChange: ((a: { value: unknown }) => unknown)[] }; type: string }
    // text, not select: a Postgres enum would block removing a token later
    expect(background.type).toBe('text')
    expect(background.custom.atelierToken).toBe(true)
    expect(background.custom.atelierOptions.map((o) => o.value)).toContain('color.primary')
    expect(background.hooks.beforeChange[0]({ value: 'color.primary' })).toBe('color.primary')
    expect(background.hooks.beforeChange[0]({ value: 'color.removed' })).toBeNull()
    expect(devices(fields.padding).mobile).toMatchObject({ type: 'select' })
  })

  it('adds no shared controls when the block declares none', () => {
    const plain = byName(toPayloadBlock({ ...hero, supports: [] }, defaultTokens).fields)
    expect(plain.background).toBeUndefined()
    expect(plain.padding).toBeUndefined()
  })

  it('rejects reserved names and unknown translated fields', () => {
    expect(() => toPayloadBlock({ ...hero, fields: [{ name: 'hidden', type: 'text' }], translated: [] }, defaultTokens)).toThrow(/reserved/)
    expect(() => toPayloadBlock({ ...hero, translated: ['nope'] }, defaultTokens)).toThrow(/doesn't exist/)
  })
})

describe('buildRegistry', () => {
  it('replaces a component through overrides and rejects duplicate keys', () => {
    const Other = () => null
    expect(buildRegistry([hero], { hero: Other }).get('hero')?.component).toBe(Other)
    expect(() => buildRegistry([hero, hero])).toThrow(/two blocks/)
  })
})

describe('tokens', () => {
  it('overrides one token without restating the group (FR-TOKEN-01)', () => {
    const tokens = mergeTokens({ color: { primary: '#ff0000' } })
    expect(tokens.color.primary).toBe('#ff0000')
    expect(tokens.color.text).toBe(defaultTokens.color.text)
    expect(tokens.space).toEqual(defaultTokens.space)
  })

  it('turns a known key into its variable and ignores the rest', () => {
    expect(tokenVar(defaultTokens, 'color.primary')).toBe('var(--atelier-color-primary)')
    expect(tokenVar(defaultTokens, 'color.nope')).toBeUndefined()
    expect(tokenVar(defaultTokens, 42)).toBeUndefined()
  })

  it('adds a children field for allowed child types, and rejects unknown ones (FR-BLOCK-10)', () => {
    const child = { slug: 'item', component: () => null, fields: [], label: 'Item' }
    const parent = { slug: 'cols', allowedChildren: ['item'], component: () => null, fields: [], label: 'Cols' }
    const [, cols] = toPayloadBlocks(buildRegistry([child, parent]), defaultTokens)
    const kids = cols.fields.find((f) => 'name' in f && f.name === 'children') as { blocks: { slug: string }[] }
    expect(kids.blocks.map((b) => b.slug)).toEqual(['item'])
    expect(() => toPayloadBlocks(buildRegistry([{ ...parent, allowedChildren: ['nope'] }]), defaultTokens)).toThrow(/nope/)
  })
})
