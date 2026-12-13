import { defineBlock } from '@binafold/payload-atelier'

// Dev-only block proving nesting (FR-BLOCK-10): child rows render side by side.
export const columns = defineBlock({
  slug: 'columns',
  allowedChildren: ['note'],
  component: ({ children, shared }) => (
    <section {...shared} style={{ ...shared.style, display: 'grid', gap: '1rem', gridAutoFlow: 'column' }}>
      {children}
    </section>
  ),
  fields: [],
  label: 'Columns',
})
