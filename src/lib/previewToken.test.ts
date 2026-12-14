import { describe, expect, it } from 'vitest'

import { signPreviewToken, verifyPreviewToken } from './previewToken.js'

const secret = 'test-secret'
const now = 1_800_000_000

describe('preview tokens', () => {
  it('round-trips the page id until it expires', () => {
    const token = signPreviewToken(secret, 42, now + 60)
    expect(verifyPreviewToken(secret, token, now)).toBe('42')
    expect(verifyPreviewToken(secret, token, now + 60)).toBeNull()
  })
  it('keeps string ids whole, dots included', () => {
    expect(verifyPreviewToken(secret, signPreviewToken(secret, '65f.abc', now + 60), now)).toBe('65f.abc')
  })
  it('rejects another secret, tampering and junk', () => {
    const token = signPreviewToken(secret, 42, now + 60)
    expect(verifyPreviewToken('other', token, now)).toBeNull()
    const [, sig] = token.split('.')
    const forged = `${Buffer.from(`43.${now + 60}`).toString('base64url')}.${sig}`
    expect(verifyPreviewToken(secret, forged, now)).toBeNull()
    const extended = `${Buffer.from(`42.${now + 999_999}`).toString('base64url')}.${sig}`
    expect(verifyPreviewToken(secret, extended, now)).toBeNull()
    for (const junk of [undefined, '', 'abc', 'a.b.c', `${token}.x`, 'x'.repeat(600), ['a']]) {
      expect(verifyPreviewToken(secret, junk, now)).toBeNull()
    }
  })
})
