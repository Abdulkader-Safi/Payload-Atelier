import type { Access, CollectionBeforeChangeHook, CollectionBeforeOperationHook, CollectionSlug, PayloadRequest } from 'payload'

import { Forbidden } from 'payload'

const canPublish = async (rule: Access, req: PayloadRequest, collection: CollectionSlug, id?: number | string) => {
  const result = await rule({ id, req } as Parameters<Access>[0])
  if (typeof result === 'boolean') {
    return result
  }
  // A query rule: the page has to match it. On create there's no page to match yet.
  if (id === undefined) {
    return true
  }
  const { totalDocs } = await req.payload.count({
    collection,
    overrideAccess: true,
    req,
    where: { and: [{ id: { equals: id } }, result] },
  })
  return totalDocs > 0
}

/**
 * A write without `draft` changes the live page when the page is, or becomes,
 * published: publishing, unpublishing and editing a live page all count. Those
 * need `access.publish`, checked here so REST and GraphQL can't skip it (principle 9).
 */
export const publishAccess =
  (rule: Access, collection: CollectionSlug): CollectionBeforeOperationHook =>
  async ({ args, operation, req }) => {
    // Local API calls skip access unless they ask for it, like Payload's own checks.
    if ((operation !== 'create' && operation !== 'update') || args.draft || args.overrideAccess) {
      return args
    }
    const status = (args.data as { _status?: string } | undefined)?._status
    const id = (args as { id?: number | string }).id
    let live = status === 'published'

    if (!live && operation === 'update') {
      if (id === undefined) {
        live = true // bulk update: can't tell per page, so ask for the publish rule
      } else {
        const current = await req.payload.findByID({ id, collection, depth: 0, disableErrors: true, overrideAccess: true, req })
        live = (current as { _status?: string } | null)?._status === 'published'
      }
    }

    if (live) {
      if (!(await canPublish(rule, req, collection, id))) {
        throw new Forbidden(req.t)
      }
      req.context.atelierPublishing = status !== 'draft'
    }
    return args
  }

/** Stamp publish dates; `firstPublishedAt` feeds JSON-LD, `lastPublishedAt` the sitemap. */
export const publishDates: CollectionBeforeChangeHook = ({ context, data, originalDoc }) => {
  if (context.atelierPublishing && data._status !== 'draft') {
    const now = new Date().toISOString()
    data.lastPublishedAt = now
    data.firstPublishedAt = originalDoc?.firstPublishedAt ?? now
  }
  return data
}
