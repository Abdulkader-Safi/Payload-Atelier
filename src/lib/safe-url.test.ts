import { describe, expect, it } from 'vitest'

import { safeUrl } from './safe-url.js'

describe('safeUrl (NFR-03)', () => {
  it.each([
    'https://example.com',
    'http://example.com/a?b=c#d',
    'mailto:hi@example.com',
    'tel:+96512345678',
    'sms:+96512345678',
    '/about',
    '/a:b',
    '#top',
    '?x=1:2',
    'contact',
    'HTTPS://EXAMPLE.COM',
  ])('allows %s', (url) => {
    expect(safeUrl(url)).toBe(url)
  })

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    ' javascript:alert(1)',
    '\u0001javascript:alert(1)',
    'java\nscript:alert(1)',
    'java\tscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    '',
    '   ',
    null,
    42,
  ])('refuses %j', (url) => {
    expect(safeUrl(url)).toBeNull()
  })

  // React escapes `&` in attributes, so the browser never decodes these: they stay relative paths, as in Filament
  it.each(['javascript&colon;alert(1)', '&#106;avascript:alert(1)', 'javascript&#58;alert(1)'])('leaves entity-disguised %s as a harmless relative path', (url) => {
    expect(safeUrl(url)).toBe(url)
  })

  it('trims surrounding whitespace', () => {
    expect(safeUrl('  /about  ')).toBe('/about')
  })
})
