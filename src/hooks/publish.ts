import type {
  Access,
  CollectionBeforeChangeHook,
  CollectionBeforeOperationHook,
  CollectionSlug,
  PayloadRequest,
  Where,
} from 'payload'

import { Forbidden } from 'payload'

type Id = number | string

const isLive = async (req: PayloadRequest, collection: CollectionSlug, id: Id) => {
  const doc = await req.payload.findByID({ id, collection, depth: 0, disableErrors: true, overrideAccess: true, req })
  return (doc as { _status?: string } | null)?._status === 'published'
}

const matches = async (req: PayloadRequest, collection: CollectionSlug, id: Id, where: Where) => {
  const { totalDocs } = await req.payload.count({
    collection,
    overrideAccess: true,
    req,
    where: { and: [{ id: { equals: id } }, where] },
  })
  return totalDocs > 0
}

/**
 * Any write that changes the live page needs `access.publish`: publishing
 * (even sent with `draft: true`, which Payload still publishes), unpublishing,
 * editing a live page without `draft`, and restoring a version onto it.
 * Checked in `beforeOperation`, the one hook that sees the draft flag and the
 * bulk `where`, so REST and GraphQL can't skip it (principle 9).
 *
 * A query rule is matched against the page as stored, the same way Payload
 * applies a query result from `access.update`: it decides which pages a user
 * may change, not what the change may contain.
 */
export const publishAccess =
  (rule: Access, collection: CollectionSlug): CollectionBeforeOperationHook =>
  async ({ args, operation, req }) => {
    const a = args as { data?: { _status?: string }; draft?: boolean; id?: Id; overrideAccess?: boolean; where?: Where }
    // Local API calls skip access unless they ask for it, like Payload's own checks.
    if (a.overrideAccess || (operation !== 'create' && operation !== 'update' && operation !== 'restoreVersion')) {
      return args
    }
    const status = a.data?._status
    let id = a.id
    let live = status === 'published'

    if (!live && !a.draft) {
      if (operation === 'restoreVersion' && id !== undefined) {
        const version = await req.payload
          .findVersionByID({ id: id as string, collection, depth: 0, disableErrors: true, overrideAccess: true, req })
          .catch(() => null)
        if (!version) {
          return args // Payload answers 404 itself
        }
        const parent = version.parent as { id: Id } | Id
        id = typeof parent === 'object' ? parent.id : parent
        live = (version.version as { _status?: string })._status === 'published' || (await isLive(req, collection, id))
      } else if (operation === 'update') {
        live = id === undefined || (await isLive(req, collection, id))
      }
    }

    if (!live) {
      return args
    }

    const result = await rule({ id, data: a.data, req } as Parameters<Access>[0])
    if (result === false) {
      throw new Forbidden(req.t)
    }
    if (result !== true) {
      if (operation === 'update' && id === undefined) {
        // bulk update: only pages the rule allows are touched
        a.where = a.where ? { and: [a.where, result] } : result
      } else if (id !== undefined && !(await matches(req, collection, id, result))) {
        throw new Forbidden(req.t)
      }
      // create with a query rule: there's no page to match yet
    }
    req.context.atelierPublishing = status !== 'draft'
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
