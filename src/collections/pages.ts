import type { Access, CollectionConfig, CollectionSlug, FieldHook } from 'payload'

import { slugField, ValidationError } from 'payload'

import type { ResolvedOptions } from '../options.js'

import { publishAccess, publishDates } from '../hooks/publish.js'
import { keyField } from '../lib/keyField.js'
import { toPayloadBlocks } from '../registry/blocks.js'

/** Keeps letters and digits in any script, so an Arabic title gives an Arabic slug. */
export const slugify = (value: unknown): string | undefined =>
  typeof value === 'string'
    ? value
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^\p{L}\p{N}_-]+/gu, '')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') || undefined
    : undefined

/** `/` for the home page, otherwise `/{slug}`. Page type prefixes arrive in M6. */
export const computePath = ({ slug, isHome }: { isHome?: boolean | null; slug?: null | string }): null | string =>
  isHome ? '/' : slug ? `/${slug}` : null

// Runs after the slug row's hook, which assigns the generated slug synchronously.
const pathHook: FieldHook = ({ data, originalDoc }) =>
  computePath({
    slug: data?.slug ?? originalDoc?.slug,
    isHome: data?.isHome ?? originalDoc?.isHome,
  })

// A user of the admin's auth collection, not any authenticated user: a site's
// customer accounts must not be able to edit pages.
export const isAdminUser: Access = ({ req }) => req.user?.collection === req.payload.config.admin.user

const publishedOrAdmin: Access = (args) => (isAdminUser(args) ? true : { _status: { equals: 'published' } })

export const pagesCollection = (resolved: ResolvedOptions): CollectionConfig => {
  const { access = {} } = resolved.options
  const layoutKeys = Object.keys(resolved.layouts)

  return {
    slug: resolved.collectionSlug,
    access: {
      create: access.create ?? isAdminUser,
      delete: access.delete ?? isAdminUser,
      read: access.read ?? publishedOrAdmin,
      update: access.update ?? isAdminUser,
    },
    admin: {
      components: resolved.enabled ? { edit: { beforeDocumentControls: ['@binafold/payload-atelier/client#EditPageButton'] } } : {},
      defaultColumns: ['title', 'path', '_status', 'updatedAt'],
      useAsTitle: 'title',
    },
    fields: [
      { name: 'title', type: 'text', localized: true, required: true },
      slugField({ localized: true, slugify: ({ valueToSlugify }) => slugify(valueToSlugify) }),
      {
        name: 'path',
        type: 'text',
        admin: { position: 'sidebar', readOnly: true },
        hooks: { beforeChange: [pathHook] },
        index: true,
        localized: true,
      },
      {
        name: 'isHome',
        type: 'checkbox',
        admin: { position: 'sidebar' },
        defaultValue: false,
        index: true,
        label: 'Home page',
      },
      keyField(
        {
          name: 'layout',
          admin: { hidden: layoutKeys.length < 2, position: 'sidebar' },
          defaultValue: resolved.defaultLayout,
        },
        layoutKeys.map((key) => ({ label: resolved.layouts[key].label, value: key })),
        resolved.defaultLayout,
      ),
      {
        name: 'firstPublishedAt',
        type: 'date',
        admin: { hidden: true },
      },
      {
        name: 'lastPublishedAt',
        type: 'date',
        admin: { position: 'sidebar', readOnly: true },
      },
      {
        name: 'sections',
        type: 'blocks',
        blocks: toPayloadBlocks(resolved.registry, resolved.tokens, resolved.mediaCollection),
      },
    ],
    hooks: {
      beforeChange: [publishDates],
      beforeOperation: [publishAccess(access.publish ?? access.update ?? isAdminUser, resolved.collectionSlug)],
      beforeValidate: [
        // One home page per site. A query, so it works the same on every adapter.
        async ({ data, originalDoc, req }) => {
          if (!data?.isHome) {
            return data
          }
          const { docs } = await req.payload.find({
            collection: resolved.collectionSlug,
            depth: 0,
            limit: 1,
            overrideAccess: true,
            req,
            where: { and: [{ isHome: { equals: true } }, ...(originalDoc?.id ? [{ id: { not_equals: originalDoc.id } }] : [])] },
          })
          if (docs.length) {
            throw new ValidationError({
              collection: resolved.collectionSlug,
              errors: [{ message: `"${String((docs[0] as { title?: unknown }).title)}" is already the home page`, path: 'isHome' }],
            })
          }
          return data
        },
      ],
    },
    versions: {
      drafts: { autosave: { interval: 500 } },
      maxPerDoc: resolved.revisionsKeep,
    },
  }
}
