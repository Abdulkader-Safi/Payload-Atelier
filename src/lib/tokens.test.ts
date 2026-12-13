import { readFileSync } from 'fs'
import { describe, expect, it } from 'vitest'

import { tokensCss } from '../rsc/AtelierTokens.js'
import { defaultTokens, mergeTokens, tokenVar } from './tokens.js'

describe('tokens', () => {
  it('overrides one token without restating its group (FR-TOKEN-01)', () => {
    const tokens = mergeTokens({ color: { primary: '#0a7' } })
    expect(tokens.color.primary).toBe('#0a7')
    expect(tokens.color.text).toBe(defaultTokens.color.text)
    expect(tokens.space).toEqual(defaultTokens.space)
  })

  it('references resolve to the variable, so a new value recolours every use (FR-TOKEN-03)', () => {
    expect(tokenVar(defaultTokens, 'color.primary')).toBe('var(--atelier-color-primary)')
    expect(tokenVar(defaultTokens, 'color.nope')).toBeUndefined()
    expect(tokensCss(mergeTokens({ color: { primary: '#0a7' } }))).toContain('--atelier-color-primary:#0a7')
  })

  it('keys the RTL font on dir, so any RTL locale gets it (FR-TOKEN-04)', () => {
    expect(tokensCss(defaultTokens)).toContain('[dir="rtl"]{--atelier-font-sans:var(--atelier-font-arabic)}')
  })

  it('maps every default token into tailwind.css', () => {
    const css = readFileSync(new URL('../styles/tailwind.css', import.meta.url), 'utf8')
    for (const [group, values] of Object.entries(defaultTokens)) {
      for (const name of Object.keys(values)) {
        expect(css, `${group}.${name}`).toContain(`var(--atelier-${group}-${name})`)
      }
    }
  })
})
