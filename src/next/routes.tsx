import type { Metadata } from 'next'
import type { SanitizedConfig } from 'payload'

import { connection } from 'next/server.js'
import { getPayload } from 'payload'

import { SITE_SLUG } from '../globals/site.js'
import { getAtelier } from '../index.js'
import { aiCrawlers, aiRobotsGroups } from '../lib/aiCrawlers.js'
import { PREVIEW_PARAM, verifyPreviewToken } from '../lib/previewToken.js'
import { layoutFor } from '../options.js'
import { PreviewBridge } from '../preview/PreviewBridge.js'
import { AtelierTokens } from '../rsc/AtelierTokens.js'
import { RenderBlocks } from '../rsc/RenderBlocks.js'
import { localesOf, localizedPath, resolvePage } from '../rsc/resolvePage.js'
import { pageMetadata, siteOrigin } from './metadata.js'

type Config = Promise<SanitizedConfig> | SanitizedConfig
type PageArgs = { params: Promise<{ path?: string[] }>; searchParams?: Promise<Record<string, string | string[] | undefined>> }

const lookup = async (config: Config, args: PageArgs) => {
  await connection() // per request, never prerendered at build: the database may not exist yet
  const payload = await getPayload({ config })
  const { path } = await args.params
  const token = (await args.searchParams)?.[PREVIEW_PARAM]
  if (token === undefined) {
    return { payload, preview: false, resolved: await resolvePage({ payload, segments: path }) }
  }
  // A bad or expired token, or one whose maker no longer exists, is a 404, never the published page.
  const grant = verifyPreviewToken(payload.secret, token)
  const collections = payload.collections as Record<string, { config: { auth?: unknown } } | undefined>
  const user = grant && collections[grant.user.collection]?.config.auth
    ? ((await payload
        .findByID({ id: grant.user.id, collection: grant.user.collection as never, depth: 0, disableErrors: true, overrideAccess: true })
        .catch(() => null)) as null | Record<string, unknown>)
    : null
  const preview = grant && user ? { pageId: grant.pageId, user: { ...user, collection: grant.user.collection } as never } : undefined
  return { payload, preview: true, resolved: preview ? await resolvePage({ payload, preview, segments: path }) : null }
}

/**
 * The catch-all page and its metadata, for `app/(frontend)/[[...path]]/page.tsx`.
 * The host passes its config because a package can't import `@payload-config`:
 * Next doesn't apply the host's tsconfig paths inside node_modules.
 */
export const atelierPage = (config: Config) => {
  const Page = async (args: PageArgs) => {
    const { payload, preview, resolved } = await lookup(config, args)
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
        <Layout locale={locale} page={page} preview={preview}>
          <RenderBlocks
            config={payload.config}
            editing={preview}
            locale={locale}
            pageId={page.id}
            sections={page.sections as never}
          />
        </Layout>
        {/* Only a page opened with a valid token ships the preview script. */}
        {preview ? <PreviewBridge /> : null}
      </div>
    )
  }

  const generateMetadata = async (args: PageArgs): Promise<Metadata> => {
    const { payload, preview, resolved } = await lookup(config, args)
    if (resolved?.kind !== 'page') {
      return {}
    }
    // A preview is never indexed, and needs no more than its title.
    if (preview) {
      return { robots: { follow: false, index: false }, title: { absolute: String(resolved.page.title ?? '') } }
    }
    return pageMetadata({ locale: resolved.locale, page: resolved.page, payload })
  }

  return { default: Page, generateMetadata }
}


/** Minimal sitemap: every published page in every locale. Hreflang, noindex and XSL arrive in M7. */
export const atelierSitemap = (config: Config) => async (request: Request) => {
  await connection() // without this, next build runs the handler once and serves a frozen sitemap
  const payload = await getPayload({ config })
  const atelier = getAtelier(payload.config)
  if (!atelier?.enabled) {
    return new Response('Not found', { status: 404 })
  }
  const { defaultLocale, locales } = localesOf(payload.config)
  const base = await siteOrigin(payload, request)
  const urls: string[] = []
  for (const locale of locales.length ? locales.map((l) => l.code) : [undefined]) {
    const { docs } = await payload.find({
      collection: atelier.collectionSlug,
      depth: 0,
      locale: locale as 'all',
      overrideAccess: false, // the host's read access applies, as on the pages themselves
      pagination: false,
      select: { path: true, seo: { excludeFromSitemap: true, noindex: true }, updatedAt: true },
      where: { _status: { equals: 'published' } },
    })
    for (const doc of docs as { path?: null | string; seo?: { excludeFromSitemap?: boolean | null; noindex?: boolean | null }; updatedAt?: string }[]) {
      // noindex and exclude are per locale (FR-SEO-04); filtered here because a "not true"
      // query skips empty values on some adapters
      if (!doc.path || doc.seo?.noindex || doc.seo?.excludeFromSitemap) {
        continue
      }
      const path = localizedPath(doc.path, locale, defaultLocale)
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

export const atelierRobots = (config: Config) => async (request: Request) => {
  await connection()
  const payload = await getPayload({ config })
  const origin = await siteOrigin(payload, request)
  // AI crawlers the site blocks, one group each (FR-AIO-02)
  const site = (await payload.findGlobal({ slug: SITE_SLUG as never, depth: 0 }).catch(() => null)) as {
    aiCrawlers?: { blocked?: null | string[]; mode?: string }
  } | null
  const ai = site?.aiCrawlers?.mode === 'block' ? aiRobotsGroups(site.aiCrawlers.blocked ?? [], aiCrawlers(getAtelier(payload.config)?.options.aiCrawlers)) : ''
  return new Response(
    // robots.txt only takes an absolute sitemap URL; with no known origin the line is left out
    `User-agent: *\nAllow: /\n${ai ? `\n${ai}` : ''}${origin ? `\nSitemap: ${origin}/sitemap.xml\n` : ''}`,
    {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    },
  )
}
