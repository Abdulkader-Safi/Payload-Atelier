import type { Metadata } from 'next'
import type { SanitizedConfig } from 'payload'

import { connection } from 'next/server.js'
import { getPayload } from 'payload'

import { getAtelier } from '../index.js'
import { layoutFor } from '../options.js'
import { AtelierTokens } from '../rsc/AtelierTokens.js'
import { RenderBlocks } from '../rsc/RenderBlocks.js'
import { localesOf, resolvePage } from '../rsc/resolvePage.js'

type Config = Promise<SanitizedConfig> | SanitizedConfig
type PageArgs = { params: Promise<{ path?: string[] }> }

const lookup = async (config: Config, args: PageArgs) => {
  await connection() // per request, never prerendered at build: the database may not exist yet
  const payload = await getPayload({ config })
  const { path } = await args.params
  return { payload, resolved: await resolvePage({ payload, segments: path }) }
}

/**
 * The catch-all page and its metadata, for `app/(frontend)/[[...path]]/page.tsx`.
 * The host passes its config because a package can't import `@payload-config`:
 * Next doesn't apply the host's tsconfig paths inside node_modules.
 */
export const atelierPage = (config: Config) => {
  const Page = async (args: PageArgs) => {
    const { payload, resolved } = await lookup(config, args)
    // Imported here, not at the top: the sitemap and robots route handlers share
    // this module, and next/navigation can't load in a route handler.
    const { notFound, permanentRedirect } = await import('next/navigation.js')
    if (!resolved) {
      return notFound()
    }
    if (resolved.kind === 'redirect') {
      return permanentRedirect(resolved.to)
    }
    const atelier = getAtelier(payload.config)!
    const { locale, page, rtl } = resolved
    const Layout = layoutFor(atelier, page.layout).component
    return (
      // The host's root layout owns <html>, so lang and dir go on the page root (FR-I18N-05).
      <div data-atelier-page="" dir={rtl ? 'rtl' : 'ltr'} lang={locale}>
        <AtelierTokens config={payload.config} />
        <Layout locale={locale} page={page} preview={false}>
          <RenderBlocks
            config={payload.config}
            locale={locale}
            pageId={page.id}
            sections={page.sections as never}
          />
        </Layout>
      </div>
    )
  }

  const generateMetadata = async (args: PageArgs): Promise<Metadata> => {
    const { resolved } = await lookup(config, args)
    // Full SEO fields arrive in M7.
    return resolved?.kind === 'page' ? { title: String(resolved.page.title ?? '') } : {}
  }

  return { default: Page, generateMetadata }
}

const origin = (config: SanitizedConfig) =>
  (config.serverURL || process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/$/, '')

/** Minimal sitemap: every published page in every locale. Hreflang, noindex and XSL arrive in M7. */
export const atelierSitemap = (config: Config) => async () => {
  await connection() // without this, next build runs the handler once and serves a frozen sitemap
  const payload = await getPayload({ config })
  const atelier = getAtelier(payload.config)
  if (!atelier?.enabled) {
    return new Response('Not found', { status: 404 })
  }
  const { defaultLocale, locales } = localesOf(payload.config)
  const base = origin(payload.config)
  const urls: string[] = []
  for (const locale of locales.length ? locales.map((l) => l.code) : [undefined]) {
    const { docs } = await payload.find({
      collection: atelier.collectionSlug,
      depth: 0,
      locale: locale as 'all',
      overrideAccess: false, // the host's read access applies, as on the pages themselves
      pagination: false,
      select: { path: true, updatedAt: true },
      where: { _status: { equals: 'published' } },
    })
    for (const doc of docs as { path?: null | string; updatedAt?: string }[]) {
      if (!doc.path) {
        continue
      }
      const prefix = locale && locale !== defaultLocale ? `/${locale}` : ''
      const path = prefix && doc.path === '/' ? prefix : `${prefix}${doc.path}`
      urls.push(
        `<url><loc>${encodeURI(base + path)}</loc>${doc.updatedAt ? `<lastmod>${doc.updatedAt}</lastmod>` : ''}</url>`,
      )
    }
  }
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  )
}

export const atelierRobots = (config: Config) => async () => {
  await connection()
  const payload = await getPayload({ config })
  return new Response(
    `User-agent: *\nAllow: /\n\nSitemap: ${origin(payload.config)}/sitemap.xml\n`,
    {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    },
  )
}
