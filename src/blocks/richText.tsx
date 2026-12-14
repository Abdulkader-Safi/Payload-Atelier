import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'

import { RichText as LexicalRichText } from '@payloadcms/richtext-lexical/react'

import type { BlockProps } from '../options.js'

import { lexicalToMarkdown, mdText } from '../lib/markdown.js'
import { defineBlock } from '../options.js'

type RichTextData = { body?: null | SerializedEditorState; heading?: null | string }

// Ported from Filament's rich-text.blade.php. The body uses the host's Lexical config.
export const RichText = ({ data, shared }: BlockProps<RichTextData>) => (
  <section {...shared} className={`${shared.className ?? ''} px-6 py-16`}>
    <div className="mx-auto max-w-2xl">
      {data.heading ? <h2 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">{data.heading}</h2> : null}
      {data.body ? <LexicalRichText className="mt-6 space-y-4 leading-relaxed text-pretty" data={data.body} /> : null}
    </div>
  </section>
)

export const richText = defineBlock<RichTextData>({
  slug: 'richText',
  component: RichText,
  defaults: { heading: 'A section heading' },
  fields: [
    { name: 'heading', type: 'text' },
    { name: 'body', type: 'richText' },
  ],
  icon: 'bars-3-bottom-left',
  label: 'Rich text',
  labelField: 'heading',
  supports: ['background', 'padding'],
  toMarkdown: ({ data }) => [data.heading && `## ${mdText(data.heading)}`, lexicalToMarkdown(data.body)].filter(Boolean).join('\n\n'),
  translated: ['heading', 'body'],
})
