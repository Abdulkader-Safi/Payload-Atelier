import { buildConfig } from 'payload'
import { describe, expect, it } from 'vitest'

import { atelier, getAtelier } from './index.js'
import { layoutFor, resolveOptions } from './options.js'

describe('atelier options', () => {
  it('rejects unknown and mistyped options at compile time (FR-INSTALL-04)', () => {
    // @ts-expect-error unknown option
    atelier({ blokcs: [] })
    // @ts-expect-error wrong type
    atelier({ enabled: 'yes' })
    // @ts-expect-error a block needs a component
    atelier({ blocks: [{ slug: 'hero', fields: [], label: 'Hero' }] })
    // @ts-expect-error unknown shared control
    atelier({ blocks: [{ slug: 'x', component: () => null, fields: [], label: 'X', supports: ['margin'] }] })
    expect(true).toBe(true)
  })

  it('stores resolved defaults on the config', async () => {
    const config = await buildConfig({
      plugins: [atelier({ revisions: { keep: 5 } })],
      secret: 'test',
    } as Parameters<typeof buildConfig>[0])
    const resolved = getAtelier(config)
    expect(resolved?.enabled).toBe(true)
    expect(resolved?.collectionSlug).toBe('atelier-pages')
    expect(resolved?.revisionsKeep).toBe(5)
    expect(resolved?.linkExpiry).toBe(86_400)
  })

  it('falls back to the default layout for a removed key, and rejects a bad default (FR-LAYOUT-03)', () => {
    const site = { component: () => null, label: 'Site' }
    const bare = { component: () => null, label: 'Bare' }
    const resolved = resolveOptions({ defaultLayout: 'site', layouts: { bare, site } })
    expect(layoutFor(resolved, 'bare')).toBe(bare)
    expect(layoutFor(resolved, 'docs')).toBe(site)
    expect(layoutFor(resolved, undefined)).toBe(site)
    expect(() => resolveOptions({ defaultLayout: 'docs', layouts: { site } })).toThrow(/defaultLayout "docs"/)
  })
})
