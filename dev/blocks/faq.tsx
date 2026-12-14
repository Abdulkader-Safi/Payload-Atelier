import { defineBlock, nodeId, question } from '@binafold/payload-atelier'

type Faq = { items?: { answer?: string; question?: string }[] }

// Dev-only block proving block structured data (FR-BLOCK-08, FR-SCHEMA-04) until the
// bundled FAQ block lands with the block library.
export const faq = defineBlock<Faq>({
  slug: 'faq',
  component: ({ data, shared }) => (
    <section {...shared}>
      {data.items?.map((item, i) => (
        <details key={i}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </section>
  ),
  fields: [
    {
      name: 'items',
      type: 'array',
      fields: [
        { name: 'question', type: 'text', localized: true },
        { name: 'answer', type: 'textarea', localized: true },
      ],
    },
  ],
  label: 'FAQ',
  // every FAQ block on a page shares one @id, so they merge into one FAQPage
  structuredData: ({ data, locale, url }) => {
    const mainEntity = (data.items ?? []).map((i) => question(i.question, i.answer)).filter(Boolean)
    return mainEntity.length ? [{ '@id': nodeId(url, 'faq'), '@type': 'FAQPage', inLanguage: locale, mainEntity }] : []
  },
})
