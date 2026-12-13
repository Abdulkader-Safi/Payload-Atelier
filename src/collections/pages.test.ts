import { describe, expect, it } from 'vitest'

import { computePath, slugify } from './pages.js'

describe('slugify', () => {
  it('keeps letters in any script', () => {
    expect(slugify('About us')).toBe('about-us')
    expect(slugify('من نحن')).toBe('من-نحن')
    expect(slugify('  Café & Bar!  ')).toBe('café-bar')
    expect(slugify('!!!')).toBeUndefined()
    expect(slugify(42)).toBeUndefined()
  })
})

describe('computePath', () => {
  it('gives / for the home page and /{slug} otherwise', () => {
    expect(computePath({ slug: 'home', isHome: true })).toBe('/')
    expect(computePath({ slug: 'about' })).toBe('/about')
    expect(computePath({ slug: null })).toBeNull()
  })
})
