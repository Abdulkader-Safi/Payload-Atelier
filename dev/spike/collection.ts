import type { CollectionConfig } from 'payload'

// M0 spike 1: throwaway. One block with the four field types the editor must handle.
export const SpikePages: CollectionConfig = {
  slug: 'spike-pages',
  fields: [
    { name: 'title', type: 'text', localized: true },
    // spike 3: unique per locale
    { name: 'slug', type: 'text', index: true, localized: true, unique: true },
    // spike 5: page type decides which blocks are allowed
    { name: 'pageType', type: 'select', defaultValue: 'page', options: ['page', 'post'] },
    {
      name: 'sections',
      type: 'blocks',
      blocks: [
        { slug: 'spikeQuote', fields: [{ name: 'quote', type: 'text', localized: true }] },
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
      filterOptions: ({ data }) => (data?.pageType === 'post' ? ['spike'] : true),
    },
  ],
  versions: { drafts: { autosave: { interval: 500 } }, maxPerDoc: 20 },
}
