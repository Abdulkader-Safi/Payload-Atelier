import { describe, expect, it } from 'vitest'

import { signPreviewToken, verifyPreviewToken } from './previewToken.js'

const secret = 'test-secret'
const now = 1_800_000_000
const grant = { pageId: '42', user: { id: '7', collection: 'users' } }

describe('preview tokens', () => {
  it('round-trips the page and the minting user until it expires', () => {
    const token = signPreviewToken(secret, grant, now + 60)
    expect(verifyPreviewToken(secret, token, now)).toEqual(grant)
    expect(verifyPreviewToken(secret, token, now + 60)).toBeNull()
  })
  it('keeps string ids whole, dots included', () => {
    const odd = { pageId: '65f.abc', user: { id: 'a.b', collection: 'admins' } }
    expect(verifyPreviewToken(secret, signPreviewToken(secret, odd, now + 60), now)).toEqual(odd)
  })
  it('rejects another secret, tampering and junk', () => {
    const token = signPreviewToken(secret, grant, now + 60)
    expect(verifyPreviewToken('other', token, now)).toBeNull()
    const [, sig] = token.split('.')
    const forge = (json: object) => `${Buffer.from(JSON.stringify(json)).toString('base64url')}.${sig}`
    expect(verifyPreviewToken(secret, forge({ c: 'users', e: now + 60, p: '43', u: '7' }), now)).toBeNull()
    expect(verifyPreviewToken(secret, forge({ c: 'users', e: now + 999_999, p: '42', u: '7' }), now)).toBeNull()
    expect(verifyPreviewToken(secret, forge({ c: 'users', e: now + 60, p: '42', u: '1' }), now)).toBeNull()
    for (const junk of [undefined, '', 'abc', 'a.b.c', `${token}.x`, 'x'.repeat(1100), ['a']]) {
      expect(verifyPreviewToken(secret, junk, now)).toBeNull()
    }
  })
})
