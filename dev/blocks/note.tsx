import { defineBlock } from '@binafold/payload-atelier'

type Note = { body?: string; heading?: string; tone?: string }

// Dev-only test block: one translated text, one translated array, one shared select.
export const note = defineBlock<{ items?: { label?: string }[] } & Note>({
  slug: 'note',
  component: ({ data, shared }) => (
    <section {...shared}>
      <h2>{data.heading}</h2>
      <p data-tone={data.tone}>{data.body}</p>
      <ul>{data.items?.map((item, i) => <li key={i}>{item.label}</li>)}</ul>
    </section>
  ),
  defaults: { heading: 'A note', tone: 'plain' },
  fields: [
    { name: 'heading', type: 'text' },
    { name: 'body', type: 'textarea' },
    { name: 'tone', type: 'select', options: ['plain', 'loud'] },
    { name: 'items', type: 'array', fields: [{ name: 'label', type: 'text' }] },
  ],
  label: 'Note',
  labelField: 'heading',
  supports: ['background', 'padding'],
  translated: ['heading', 'body', 'items'],
})
