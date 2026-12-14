import type { BlockProps } from '../options.js'

import { mdText } from '../lib/markdown.js'
import { defineBlock } from '../options.js'
import { H2, media, mediaField, type MediaValue } from './media.js'

type Item = { avatar?: MediaValue; name?: null | string; quote?: null | string; role?: null | string }
type TestimonialsData = { heading?: null | string; items?: Item[] | null }

// Ported from Filament's testimonials.blade.php. <q> gives each language its own quote marks.
export const Testimonials = ({ data, shared }: BlockProps<TestimonialsData>) => (
  <section {...shared} className={`${shared.className ?? ''} px-6 py-16`}>
    <div className="mx-auto max-w-5xl">
      {data.heading ? <h2 className={`mb-10 ${H2}`}>{data.heading}</h2> : null}
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
        {(data.items ?? []).map((item, i) => {
          const avatar = media(item.avatar)
          return (
            <figure className="rounded-xl border border-atelier-border p-6" key={i}>
              <blockquote className="text-pretty">
                <q>{item.quote}</q>
              </blockquote>
              <figcaption className="mt-4 flex items-center gap-3">
                {/* decorative: the name beside it says who it is */}
                {avatar ? <img alt="" className="h-10 w-10 rounded-full object-cover" height={40} loading="lazy" src={avatar.src} width={40} /> : null}
                <div>
                  <div className="text-sm font-medium">{item.name}</div>
                  {item.role ? <div className="text-sm text-atelier-muted">{item.role}</div> : null}
                </div>
              </figcaption>
            </figure>
          )
        })}
      </div>
    </div>
  </section>
)

export const testimonials = defineBlock<TestimonialsData>({
  slug: 'testimonials',
  category: 'Content',
  component: Testimonials,
  defaults: { heading: 'What clients say', items: [{ name: 'A client', quote: 'They shipped it, and it works.', role: 'Managing Director' }] },
  fields: [
    { name: 'heading', type: 'text' },
    {
      name: 'items',
      type: 'array',
      fields: [
        { name: 'quote', type: 'textarea', required: true },
        { name: 'name', type: 'text', required: true },
        { name: 'role', type: 'text' },
        mediaField('avatar', 'Photo'),
      ],
    },
  ],
  icon: 'chat-bubble-bottom-center-text',
  label: 'Testimonials',
  labelField: 'heading',
  supports: ['background', 'padding'],
  toMarkdown: ({ data }) =>
    [data.heading && `## ${mdText(data.heading)}`, ...(data.items ?? []).map((i) => `> ${mdText(i.quote)}\n>\n> ${[mdText(i.name), i.role && mdText(i.role)].filter(Boolean).join(', ')}`)]
      .filter(Boolean)
      .join('\n\n'),
  translated: ['heading', 'items'],
})
