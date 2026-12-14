import { createHmac, timingSafeEqual } from 'node:crypto'

/** The query parameter carrying a preview token (FR-EDIT-03). */
export const PREVIEW_PARAM = 'atelier-preview'

/** What a token grants: one page, read with the access of the user who made the token. */
export type PreviewGrant = { pageId: string; user: { collection: string; id: string } }

const mac = (secret: string, payload: string) => createHmac('sha256', secret).update(payload).digest()

/**
 * `base64url(json).base64url(HMAC-SHA256(secret, json))`, json = `{ p, c, u, e }`: page id,
 * the minting user's collection and id, expiry in Unix seconds. The preview reads the page
 * as that user, so a token never shows more than its maker can see. Server only.
 */
export const signPreviewToken = (secret: string, grant: PreviewGrant, expiresAt: number): string => {
  const json = JSON.stringify({ c: grant.user.collection, e: expiresAt, p: String(grant.pageId), u: String(grant.user.id) })
  return `${Buffer.from(json).toString('base64url')}.${mac(secret, json).toString('base64url')}`
}

/** The grant in a token, or null when it's malformed, tampered with or expired. */
export const verifyPreviewToken = (secret: string, token: unknown, now = Math.floor(Date.now() / 1000)): null | PreviewGrant => {
  if (typeof token !== 'string' || token.length > 1024) {
    return null
  }
  const [encoded, signature, extra] = token.split('.')
  if (!encoded || !signature || extra !== undefined) {
    return null
  }
  const json = Buffer.from(encoded, 'base64url').toString()
  const given = Buffer.from(signature, 'base64url')
  const expected = mac(secret, json)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return null
  }
  try {
    const { c, e, p, u } = JSON.parse(json) as Record<string, unknown>
    if (typeof p !== 'string' || typeof c !== 'string' || typeof u !== 'string' || typeof e !== 'number' || e <= now) {
      return null
    }
    return { pageId: p, user: { id: u, collection: c } }
  } catch {
    return null
  }
}
