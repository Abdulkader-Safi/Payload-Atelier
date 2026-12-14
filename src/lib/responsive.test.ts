import { describe, expect, it } from 'vitest'

import { deviceValues, responsiveField, sectionCss } from './responsive.js'

const bp = { mobile: 767, tablet: 1024 }

describe('responsive values', () => {
  it('reads a plain stored value as the desktop value', () => {
    expect(deviceValues('loose')).toEqual({ desktop: 'loose' })
    expect(deviceValues({ desktop: 'loose', mobile: 'tight' })).toEqual({ desktop: 'loose', mobile: 'tight' })
    expect(deviceValues(null)).toEqual({})
  })

  it('writes desktop rules, then a media query per smaller device, scoped to the section', () => {
    expect(sectionCss('abc', { desktop: { 'padding-block': '4rem' }, mobile: { 'padding-block': '1rem' } }, bp)).toBe(
      '[data-atelier-block="abc"]{padding-block:4rem}@media (max-width:767px){[data-atelier-block="abc"]{padding-block:1rem}}',
    )
    expect(sectionCss('abc', {}, bp)).toBe('')
  })

  it('keeps anything that could close the style element out of the CSS', () => {
    const css = sectionCss('a"]</style><script>', { desktop: { '--atelier-x': 'red;}</style><script>alert(1)</script>' } }, bp)
    expect(css).not.toMatch(/[<>]/)
    expect(css).toMatch(/^\[data-atelier-block="astylescript"\]\{--atelier-x:red\/stylescriptalert\(1\)\/script\}$/)
  })

  it('stores one copy of the field per device; only desktop keeps its default', () => {
    const group = responsiveField({ name: 'align', type: 'select', defaultValue: 'left', options: ['left', 'center'] })
    expect(group).toMatchObject({ name: 'align', type: 'group', custom: { atelierResponsive: true } })
    expect(group.fields.map((f) => [(f as { name: string }).name, (f as { defaultValue?: unknown }).defaultValue])).toEqual([
      ['desktop', 'left'],
      ['tablet', undefined],
      ['mobile', undefined],
    ])
  })
})

describe('hide on device', () => {
  it('hides in exact width ranges, without cascading to smaller devices', () => {
    expect(sectionCss('h', {}, bp, { devices: ['desktop', 'mobile'] })).toBe(
      '@media (min-width:1025px){[data-atelier-block="h"]{display:none}}@media (max-width:767px){[data-atelier-block="h"]{display:none}}',
    )
    expect(sectionCss('h', {}, bp, { devices: ['tablet'] })).toBe('@media (min-width:768px) and (max-width:1024px){[data-atelier-block="h"]{display:none}}')
  })

  it('lets the editor dim instead of hiding', () => {
    expect(sectionCss('h', {}, bp, { css: 'opacity:.35', devices: ['mobile'] })).toBe('@media (max-width:767px){[data-atelier-block="h"]{opacity:.35}}')
  })
})
