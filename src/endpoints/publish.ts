import type { Endpoint, PayloadHandler } from 'payload'

import { addDataAndFileToRequest, NotFound, ValidationError } from 'payload'

import type { ResolvedOptions } from '../options.js'

/**
 * Thin wrappers over Payload's update: the publish rule lives in the
 * collection's hooks, so these add nothing the REST API couldn't do. They give
 * the editor one call per action and a 409 with field errors when the draft
 * doesn't validate.
 */
const handler =
  (resolved: ResolvedOptions, status: 'draft' | 'published'): PayloadHandler =>
  async (req) => {
    await addDataAndFileToRequest(req)
    const pageId = (req.data as { pageId?: number | string } | undefined)?.pageId
    if (pageId === undefined) {
      return Response.json({ errors: [{ message: 'pageId is required' }] }, { status: 400 })
    }

    const exists = await req.payload
      .findByID({
        id: pageId,
        collection: resolved.collectionSlug,
        depth: 0,
        disableErrors: true,
        draft: true,
        overrideAccess: false,
        req,
      })
      // An id the adapter can't parse (not an ObjectId on Mongo) is a missing page too.
      .catch(() => null)
    if (!exists) {
      throw new NotFound(req.t)
    }

    try {
      await req.payload.update({
        id: pageId,
        collection: resolved.collectionSlug,
        data: { _status: status },
        depth: 0,
        overrideAccess: false,
        req,
      })
    } catch (error) {
      if (error instanceof ValidationError) {
        return Response.json({ errors: [{ data: error.data, message: error.message }] }, { status: 409 })
      }
      throw error
    }
    return Response.json({ status })
  }

export const publishEndpoints = (resolved: ResolvedOptions): Endpoint[] => [
  { handler: handler(resolved, 'published'), method: 'post', path: '/atelier/publish' },
  { handler: handler(resolved, 'draft'), method: 'post', path: '/atelier/unpublish' },
]
