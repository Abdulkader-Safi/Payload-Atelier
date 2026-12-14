import type { BlockProps } from '../options.js'

import { mdText } from '../lib/markdown.js'
import { defineBlock } from '../options.js'
import { nodeId, question } from '../schema/graph.js'
import { H2 } from './media.js'

type Item = { answer?: null | string; question?: null | string }
type FaqData = { heading?: null | string; items?: Item[] | null }

// Ported from Filament's faq.blade.php. Plain <details>, so it works with no JavaScript.
export const Faq = ({ data, shared }: BlockProps<FaqData>) => (
  <section {...shared} className={`${shared.className ?? ''} px-6 py-16`}>
    <div className="mx-auto max-w-2xl">
      {data.heading ? <h2 className={`mb-8 ${H2}`}>{data.heading}</h2> : null}
      <div className="divide-y divide-atelier-border border-y border-atelier-border">
        {(data.items ?? []).map((item, i) => (
          <details className="group py-4" key={i}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
              {item.question}
              <span aria-hidden="true" className="shrink-0 text-atelier-muted transition group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="mt-3 text-pretty text-atelier-muted">{item.answer}</p>
          </details>
        ))}
      </div>
    </div>
  </section>
)

export const faq = defineBlock<FaqData>({
  slug: 'faq',
  category: 'Content',
  component: Faq,
  defaults: { heading: 'Questions', items: [{ answer: 'Depends on the scope. Usually weeks, not months.', question: 'How long does it take?' }] },
  fields: [
    { name: 'heading', type: 'text' },
    {
      name: 'items',
      type: 'array',
      fields: [
        { name: 'question', type: 'text', required: true },
        { name: 'answer', type: 'textarea', required: true },
      ],
    },
  ],
  icon: 'question-mark-circle',
  label: 'FAQ',
  labelField: 'heading',
  // The page's @id, so two FAQ blocks merge into one FAQPage, as Filament does.
  structuredData: ({ data, locale, url }) => {
    const mainEntity = (data.items ?? []).map((i) => question(i.question, i.answer)).filter(Boolean)
    return mainEntity.length ? [{ '@id': nodeId(url, 'faq'), '@type': 'FAQPage', inLanguage: locale, mainEntity }] : []
  },
  supports: ['background', 'padding'],
  toMarkdown: ({ data }) => [data.heading && `## ${mdText(data.heading)}`, ...(data.items ?? []).map((i) => `### ${mdText(i.question)}\n\n${mdText(i.answer)}`)].filter(Boolean).join('\n\n'),
  translated: ['heading', 'items'],
})
