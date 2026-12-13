import { defineLayout } from '@binafold/payload-atelier'

// Dev-only layout: a header and footer around the blocks, to check per-page layout switching.
export const site = defineLayout({
  component: ({ children, page }) => (
    <>
      <header data-layout="site" style={{ borderBottom: '1px solid #ddd', padding: '1rem' }}>
        {String(page.title ?? '')}
      </header>
      <main>{children}</main>
      <footer style={{ borderTop: '1px solid #ddd', padding: '1rem' }}>Footer</footer>
    </>
  ),
  label: 'Site',
})

export const bare = defineLayout({ component: ({ children }) => children, label: 'Bare' })
