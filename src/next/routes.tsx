import type { Metadata } from 'next'
import type { SanitizedConfig } from 'payload'

import { connection } from 'next/server.js'
import { getPayload } from 'payload'

import { SITE_SLUG } from '../globals/site.js'
import { getAtelier } from '../index.js'
import { aiCrawlers, aiRobotsGroups } from '../lib/aiCrawlers.js'
import { PREVIEW_PARAM, verifyPreviewToken } from '../lib/previewToken.js'
import { safeUrl } from '../lib/safe-url.js'
import { layoutFor } from '../options.js'
import { PreviewBridge } from '../preview/PreviewBridge.js'
import { AtelierTokens } from '../rsc/AtelierTokens.js'
import { RenderBlocks } from '../rsc/RenderBlocks.js'
import { localesOf, localizedPath, resolvePage } from '../rsc/resolvePage.js'
import { pageGraph } from '../schema/structuredData.js'
import { pageMetadata, siteOrigin } from './metadata.js'
import { SITEMAP_XSL } from './sitemapXsl.js'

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
    // One JSON-LD graph per published page (FR-SCHEMA-02). Never in the preview: it's noindex.
    const origin = preview ? '' : await siteOrigin(payload)
    const canonical = safeUrl((page.seo as { canonical?: string } | undefined)?.canonical)
    const url = origin ? (canonical && /^https?:/.test(canonical) ? canonical : `${origin}${encodeURI(localizedPath(page.isHome ? '/' : String(page.path ?? '/'), locale, localesOf(payload.config).defaultLocale))}`) : ''
    const graph = url ? await pageGraph({ locale, origin, page, payload, url }) : null
    return (
      // The host's root layout owns <html>, so lang and dir go on the page root (FR-I18N-05).
      <div data-atelier-page="" dir={rtl ? 'rtl' : 'ltr'} lang={locale}>
        <AtelierTokens config={payload.config} />
        {graph && !graph.isEmpty() ? (
          // toJson escapes <, >, & and quotes, so typed text can't close the script element
           
          <script dangerouslySetInnerHTML={{ __html: graph.toJson() }} type="application/ld+json" />
        ) : null}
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


const xml = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

type SitemapUrl = { alternates: Record<string, string>; lastmod?: string; loc: string }

/**
 * `/sitemap.xml` per request (FR-SITE-01): every published, indexable page in every locale,
 * each with its indexable alternates and `lastmod`, plus the host's sources (FR-SITE-02),
 * deduplicated on `loc`. `?xsl` serves the stylesheet that makes it readable in a
 * browser (FR-SITE-06), so the host needs no second route file.
 */
export const atelierSitemap = (config: Config) => async (request: Request) => {
  await connection() // without this, next build runs the handler once and serves a frozen sitemap
  if (new URL(request.url).searchParams.has('xsl')) {
    return new Response(SITEMAP_XSL, { headers: { 'Content-Type': 'text/xsl; charset=utf-8' } })
  }
  const payload = await getPayload({ config })
  const atelier = getAtelier(payload.config)
  if (!atelier?.enabled) {
    return new Response('Not found', { status: 404 })
  }
  const { defaultLocale, locales } = localesOf(payload.config)
  const base = await siteOrigin(payload, request)
  const codes = locales.length ? locales.map((l) => l.code) : [undefined]

  // page id -> locale -> { url, lastmod }, indexable locales only
  const byPage = new Map<number | string, Map<string | undefined, { lastmod?: string; url: string }>>()
  for (const locale of codes) {
    const { docs } = await payload.find({
      collection: atelier.collectionSlug,
      depth: 0,
      locale: locale as 'all',
      overrideAccess: false, // the host's read access applies, as on the pages themselves
      pagination: false,
      select: { lastPublishedAt: true, path: true, seo: { excludeFromSitemap: true, noindex: true }, updatedAt: true },
      sort: 'createdAt',
      where: { _status: { equals: 'published' } },
    })
    for (const doc of docs as ({ id: number | string; lastPublishedAt?: null | string; path?: null | string; seo?: { excludeFromSitemap?: boolean | null; noindex?: boolean | null }; updatedAt?: string })[]) {
      // noindex and exclude are per locale (FR-SEO-04); filtered here because a "not true"
      // query skips empty values on some adapters
      if (!doc.path || doc.seo?.noindex || doc.seo?.excludeFromSitemap) {
        continue
      }
      const entry = byPage.get(doc.id) ?? new Map()
      entry.set(locale, { lastmod: doc.lastPublishedAt ?? doc.updatedAt, url: base + encodeURI(localizedPath(doc.path, locale, defaultLocale)) })
      byPage.set(doc.id, entry)
    }
  }

  const urls: SitemapUrl[] = []
  for (const entry of byPage.values()) {
    // an alternate pointing at a noindexed URL is the same mistake as listing it (Filament)
    const alternates = entry.size > 1 ? Object.fromEntries([...entry].map(([code, e]) => [code!, e.url])) : {}
    for (const e of entry.values()) {
      urls.push({ alternates, lastmod: e.lastmod, loc: e.url })
    }
  }
  for (const source of atelier.options.sitemap?.sources ?? []) {
    for (const locale of codes) {
      for (const e of await source({ locale, payload })) {
        const lastmod = e.lastModified ? new Date(e.lastModified).toISOString() : undefined
        urls.push({ alternates: {}, lastmod, loc: /^https?:/.test(e.url) ? e.url : base + e.url })
      }
    }
  }
  const seen = new Set<string>()
  const body = urls
    .filter((u) => !seen.has(u.loc) && seen.add(u.loc))
    .map(
      (u) =>
        `  <url>\n    <loc>${xml(u.loc)}</loc>\n${u.lastmod ? `    <lastmod>${xml(u.lastmod)}</lastmod>\n` : ''}${Object.entries(u.alternates)
          .map(([code, href]) => `    <xhtml:link rel="alternate" hreflang="${xml(code)}" href="${xml(href)}"/>\n`)
          .join('')}  </url>`,
    )
    .join('\n')
  return new Response(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<?xml-stylesheet type="text/xsl" href="/sitemap.xml?xsl"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
      body,
      '</urlset>',
      '',
    ]
      .filter((line, i) => line || i === 5)
      .join('\n'),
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
    // The admin and preview URLs stay out of search (FR-SITE-03). robots.txt only takes an absolute sitemap URL; with no known origin the line is left out
    `User-agent: *\nAllow: /\nDisallow: ${payload.config.routes.admin}\nDisallow: /*${PREVIEW_PARAM}=\n${ai ? `\n${ai}` : ''}${origin ? `\nSitemap: ${origin}/sitemap.xml\n` : ''}`,
    {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    },
  )
}
