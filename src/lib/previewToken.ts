import { createHmac, timingSafeEqual } from 'node:crypto'

/** The query parameter carrying a preview token (FR-EDIT-03). */
export const PREVIEW_PARAM = 'atelier-preview'

const b64 = (s: Buffer | string) => Buffer.from(s).toString('base64url')
const mac = (secret: string, payload: string) => createHmac('sha256', secret).update(payload).digest()

/**
 * A preview token: `base64url(pageId.expiry).base64url(HMAC-SHA256(secret, pageId.expiry))`.
 * Scoped to one page; `expiresAt` is in Unix seconds. Server only.
 */
export const signPreviewToken = (secret: string, pageId: number | string, expiresAt: number): string => {
  const payload = `${pageId}.${expiresAt}`
  return `${b64(payload)}.${b64(mac(secret, payload))}`
}

/** The page id a token grants, or null when it's malformed, tampered with or expired. */
export const verifyPreviewToken = (secret: string, token: unknown, now = Math.floor(Date.now() / 1000)): null | string => {
  if (typeof token !== 'string' || token.length > 512) {
    return null
  }
  const [encoded, signature, extra] = token.split('.')
  if (!encoded || !signature || extra !== undefined) {
    return null
  }
  const payload = Buffer.from(encoded, 'base64url').toString()
  const given = Buffer.from(signature, 'base64url')
  const expected = mac(secret, payload)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return null
  }
  const dot = payload.lastIndexOf('.')
  const pageId = payload.slice(0, dot)
  const expiresAt = Number(payload.slice(dot + 1))
  return dot > 0 && Number.isFinite(expiresAt) && expiresAt > now ? pageId : null
}
