import { defineLayout, getMenu, type LayoutProps, type MenuItem } from '@binafold/payload-atelier'

const Links = ({ items }: { items: MenuItem[] }) => (
  <ul style={{ display: 'flex', gap: '1rem', listStyle: 'none', margin: 0, padding: 0 }}>
    {items.map((item) => (
      <li key={item.href + item.label}>
        <a href={item.href} rel={item.newTab ? 'noopener' : undefined} target={item.newTab ? '_blank' : undefined}>
          {item.label}
        </a>
        {item.children.length ? <Links items={item.children} /> : null}
      </li>
    ))}
  </ul>
)

// Dev-only layout: a header with the `main` menu and a footer, to check layouts and getMenu (FR-MENU-04).
const SiteLayout = async ({ children, locale, page }: LayoutProps) => {
  // imported here: the config imports this layout, so a top-level import would be circular
  const config = (await import('@payload-config')).default
  const [main, footer] = await Promise.all([getMenu(config, 'main', locale), getMenu(config, 'footer', locale)])
  return (
    <>
      <header data-layout="site" style={{ borderBottom: '1px solid #ddd', padding: '1rem' }}>
        <span>{String(page.title ?? '')}</span>
        <nav aria-label="Main">
          <Links items={main} />
        </nav>
      </header>
      <main>{children}</main>
      <footer style={{ borderTop: '1px solid #ddd', padding: '1rem' }}>
        <nav aria-label="Footer">
          <Links items={footer} />
        </nav>
      </footer>
    </>
  )
}

export const site = defineLayout({ component: SiteLayout as never, label: 'Site' })

export const bare = defineLayout({ component: ({ children }) => children, label: 'Bare' })
