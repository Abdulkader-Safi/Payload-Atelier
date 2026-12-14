import type { Endpoint, PayloadRequest } from 'payload'

import { addDataAndFileToRequest, Forbidden, NotFound } from 'payload'

import type { ResolvedOptions } from '../options.js'

import { PREVIEW_PARAM, signPreviewToken } from '../lib/previewToken.js'
import { siteOrigin } from '../next/metadata.js'
import { localesOf, localizedPath } from '../rsc/resolvePage.js'

/**
 * The draft's URL with a signed token for this page only, valid for `preview.linkExpiry`
 * (FR-EDIT-03, FR-PUB-05). It reads the draft with the access of the user who asked.
 */
export const previewPath = (req: PayloadRequest, resolved: ResolvedOptions, id: number | string, doc: { isHome?: boolean | null; path?: null | string }) => {
  const user = req.user!
  const token = signPreviewToken(req.payload.secret, { pageId: String(id), user: { id: String(user.id), collection: user.collection } }, Math.floor(Date.now() / 1000) + resolved.linkExpiry)
  const path = localizedPath(doc.isHome ? '/' : doc.path || '/', req.locale ?? undefined, localesOf(req.payload.config).defaultLocale)
  return `${path}?${PREVIEW_PARAM}=${encodeURIComponent(token)}`
}

/** `POST /api/atelier/preview-link` `{ pageId }`: a fresh share link for the draft (FR-PUB-05). */
export const previewLinkEndpoint = (resolved: ResolvedOptions): Endpoint => ({
  handler: async (req) => {
    if (!req.user) {
      throw new Forbidden(req.t)
    }
    await addDataAndFileToRequest(req)
    const pageId = (req.data as { pageId?: number | string } | undefined)?.pageId
    const page = pageId === undefined
      ? null
      : await req.payload
          .findByID({ id: pageId, collection: resolved.collectionSlug, depth: 0, disableErrors: true, draft: true, overrideAccess: false, req, select: { isHome: true, path: true } })
          .catch(() => null)
    if (!page) {
      throw new NotFound(req.t)
    }
    const origin = await siteOrigin(req.payload, req as unknown as Request)
    return Response.json({ expiresIn: resolved.linkExpiry, url: `${origin}${previewPath(req, resolved, pageId!, page as { isHome?: boolean; path?: string })}` })
  },
  method: 'post',
  path: '/atelier/preview-link',
})
