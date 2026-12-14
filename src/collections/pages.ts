import type { Access, CollectionConfig, Field, FieldHook } from 'payload'

import { slugField, ValidationError } from 'payload'

import type { ResolvedOptions } from '../options.js'

import { pruneRevisions, publishAccess, publishDates } from '../hooks/publish.js'
import { keyField } from '../lib/keyField.js'
import { urlField } from '../lib/safe-url.js'
import { toPayloadBlocks } from '../registry/blocks.js'
import { schemaGroup } from './schemaFields.js'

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

export const pagesCollection = (resolved: ResolvedOptions, hasMedia = true, hasJobs = false): CollectionConfig => {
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
      // Two tabs, like Payload's website template (FR-SEO-01). Unnamed, so the data stays flat.
      // Slug, path, home page and layout sit in the sidebar, beside both tabs.
      {
        type: 'tabs',
        tabs: [
          { fields: [{ name: 'title', type: 'text', localized: true, required: true }], label: 'Content' },
          {
            fields: [
            {
              name: 'seo',
              type: 'group',
              fields: [
                {
                  name: 'metaTitle',
                  type: 'text',
                  admin: { description: 'Around 60 characters. Falls back to the page title.' },
                  maxLength: 70,
                },
                { name: 'metaDescription', type: 'textarea', admin: { description: 'Around 155 characters.' }, maxLength: 180 },
                ...(hasMedia
                  ? [
                {
                  name: 'shareImage',
                  type: 'upload',
                  admin: { description: '1200 by 630 is the safe size. Falls back to the site default.' },
                  label: 'Social share image',
                  relationTo: resolved.mediaCollection as never,
                },
                    ] as Field[]
                  : []),
                urlField({ name: 'canonical', admin: { description: "Leave empty to use this page's own address." }, label: 'Canonical URL' }),
                {
                  name: 'noindex',
                  type: 'checkbox',
                  admin: { description: 'Adds a noindex tag and drops the page from the sitemap. The page stays public.' },
                  label: 'Hide from search engines',
                },
                {
                  name: 'aiSummary',
                  type: 'textarea',
                  admin: {
                    description:
                      'Two or three plain sentences on what this page offers. AI tools read it in llms.txt and the structured data, and it stands in for the meta description when that is empty.',
                  },
                  label: 'AI summary',
                  maxLength: 300,
                },
                {
                  name: 'aiExclude',
                  type: 'checkbox',
                  admin: { description: 'Leaves this page out of llms.txt and its Markdown copy.' },
                  label: 'Keep out of AI tools',
                },
                {
                  name: 'excludeFromSitemap',
                  type: 'checkbox',
                  admin: { description: 'Leaves the page out of sitemap.xml but still lets search engines index it.' },
                },
              ],
              label: 'SEO',
              localized: true,
            },
            schemaGroup(),
            ],
            label: 'SEO & AIO',
          },
        ],
      },
      slugField({
        localized: true,
        // FR-SEO-05: say what the slug is and where it shows, in plain words
        overrides: (row) => ({
          ...row,
          fields: row.fields.map((f) =>
            'name' in f && f.name === 'slug' && f.type === 'text'
              ? {
                  ...f,
                  admin: {
                    ...f.admin,
                    description:
                      "The last part of the page's web address: example.com/your-slug. Leave it empty to make one from the title. Each language has its own.",
                  },
                }
              : f,
          ),
        }),
        slugify: ({ valueToSlugify }) => slugify(valueToSlugify),
      }),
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
        // edited only in the visual editor
        admin: { hidden: true },
        blocks: toPayloadBlocks(resolved.registry, resolved.tokens, resolved.mediaCollection),
      },
    ],
    hooks: {
      afterChange: [pruneRevisions(resolved.collectionSlug, resolved.revisionsKeep)],
      beforeChange: [
        publishDates,
        // FR-SEO-05: a slug is unique per locale. Payload's index refuses duplicates too, but
        // with a generic message; this one names the clashing page. Runs after the field hooks,
        // so a slug generated from the title is checked as well.
        async ({ data, originalDoc, req }) => {
          const slug = data?.slug as string | undefined
          if (!slug || slug === originalDoc?.slug) {
            return data
          }
          const { docs } = await req.payload.find({
            collection: resolved.collectionSlug,
            depth: 0,
            limit: 1,
            locale: req.locale ?? undefined,
            overrideAccess: true,
            req,
            select: { title: true },
            where: { and: [{ slug: { equals: slug } }, ...(originalDoc?.id ? [{ id: { not_equals: originalDoc.id } }] : [])] },
          })
          if (docs.length) {
            throw new ValidationError({
              collection: resolved.collectionSlug,
              errors: [{ message: `"${String((docs[0] as { title?: unknown }).title)}" already uses the slug "${slug}"`, path: 'slug' }],
            })
          }
          return data
        },
      ],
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
      // Scheduling needs a jobs runner, so it's offered only where the site already runs jobs (FR-PUB-07).
      // The job publishes as the person who scheduled it, so access.publish still applies.
      drafts: { autosave: { interval: 500 }, ...(hasJobs ? { schedulePublish: true } : {}) },
      // pruneRevisions keeps `revisions.keep` published versions; this limit would count drafts too
      maxPerDoc: 0,
    },
  }
}
