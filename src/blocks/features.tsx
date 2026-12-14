import type { BlockProps } from '../options.js'

import { mdText } from '../lib/markdown.js'
import { defineBlock } from '../options.js'
import { columnClasses, columnsField, H2 } from './media.js'

type Item = { body?: null | string; icon?: null | string; title?: null | string }
type FeaturesData = { columns?: null | string; heading?: null | string; items?: Item[] | null; subheading?: null | string }

// Ported from Filament's features.blade.php. The icon is a short mark (an emoji or symbol), not a Heroicon name: no icon set ships to the site.
export const Features = ({ data, shared }: BlockProps<FeaturesData>) => (
  <section {...shared} className={`${shared.className ?? ''} px-6 py-16`}>
    <div className="mx-auto max-w-5xl">
      {data.heading ? <h2 className={H2}>{data.heading}</h2> : null}
      {data.subheading ? <p className="mt-3 max-w-2xl text-pretty text-atelier-muted">{data.subheading}</p> : null}
      <div className={`mt-10 grid grid-cols-1 gap-8 ${columnClasses(data.columns)}`}>
        {(data.items ?? []).map((item, i) => (
          <div key={i}>
            {item.icon ? (
              <span aria-hidden="true" className="mb-3 block text-2xl leading-none">
                {item.icon}
              </span>
            ) : null}
            <h3 className="font-medium">{item.title}</h3>
            {item.body ? <p className="mt-2 text-pretty text-atelier-muted">{item.body}</p> : null}
          </div>
        ))}
      </div>
    </div>
  </section>
)

export const features = defineBlock<FeaturesData>({
  slug: 'features',
  category: 'Content',
  component: Features,
  defaults: {
    columns: '3',
    heading: 'What you get',
    items: [
      { body: 'A sentence about it.', title: 'First thing' },
      { body: 'A sentence about it.', title: 'Second thing' },
      { body: 'A sentence about it.', title: 'Third thing' },
    ],
  },
  fields: [
    { name: 'heading', type: 'text' },
    { name: 'subheading', type: 'textarea' },
    columnsField,
    {
      name: 'items',
      type: 'array',
      fields: [
        { name: 'icon', type: 'text', admin: { description: 'An emoji or symbol, shown above the title.' } },
        { name: 'title', type: 'text', required: true },
        { name: 'body', type: 'textarea' },
      ],
    },
  ],
  icon: 'squares-plus',
  label: 'Features',
  labelField: 'heading',
  supports: ['background', 'padding'],
  toMarkdown: ({ data }) =>
    [data.heading && `## ${mdText(data.heading)}`, data.subheading && mdText(data.subheading), ...(data.items ?? []).map((i) => `### ${mdText(i.title)}${i.body ? `\n\n${mdText(i.body)}` : ''}`)]
      .filter(Boolean)
      .join('\n\n'),
  translated: ['heading', 'subheading', 'items'],
})
