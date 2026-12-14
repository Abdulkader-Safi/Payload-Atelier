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
  // an optional picture for the picker (FR-EDIT-09); any image URL works
  thumbnail:
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 90'%3E%3Crect width='160' height='90' fill='%23eef2ff'/%3E%3Crect x='20' y='22' width='80' height='10' rx='2' fill='%234f46e5'/%3E%3Crect x='20' y='42' width='120' height='6' rx='2' fill='%23a5b4fc'/%3E%3Crect x='20' y='54' width='100' height='6' rx='2' fill='%23a5b4fc'/%3E%3C/svg%3E",
  translated: ['heading', 'body', 'items'],
})
