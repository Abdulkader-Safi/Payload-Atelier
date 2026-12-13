import type { CollectionConfig } from 'payload'

// M0 spike 1: throwaway. One block with the four field types the editor must handle.
export const SpikePages: CollectionConfig = {
  slug: 'spike-pages',
  fields: [
    { name: 'title', type: 'text', localized: true },
    // spike 3: unique per locale
    { name: 'slug', type: 'text', index: true, localized: true, unique: true },
    {
      name: 'sections',
      type: 'blocks',
      blocks: [
        {
          slug: 'spike',
          fields: [
            { name: 'heading', type: 'text', localized: true },
            {
              name: 'items',
              type: 'array',
              fields: [{ name: 'label', type: 'text' }],
              localized: true,
            },
            { name: 'image', type: 'upload', relationTo: 'media' },
            { name: 'body', type: 'richText', localized: true },
          ],
        },
      ],
    },
  ],
  versions: { drafts: { autosave: { interval: 500 } }, maxPerDoc: 20 },
}
