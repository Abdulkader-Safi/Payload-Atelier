import type { Metadata } from 'next'
import type { Payload } from 'payload'

import { SITE_SLUG } from '../globals/site.js'
import { getAtelier } from '../index.js'
import { safeUrl } from '../lib/safe-url.js'
import { localesOf, localizedPath } from '../rsc/resolvePage.js'

type Seo = {
  aiExclude?: boolean | null
  aiSummary?: null | string
  canonical?: null | string
  metaDescription?: null | string
  metaTitle?: null | string
  noindex?: boolean | null
  shareImage?: { url?: null | string } | null | number | string
}

let warned = false

/**
 * The site's public origin, no trailing slash: serverURL, else NEXT_PUBLIC_SERVER_URL.
 * Request headers are never trusted in production: a forged Host would end up in
 * canonical and hreflang URLs, and a CDN could cache that for everyone. In development
 * only, the request's own host is used so absolute URLs work with no config.
 * Empty means unknown; callers then leave absolute-URL tags out.
 */
export const siteOrigin = async (payload: Payload, request?: Request) => {
  const configured = payload.config.serverURL || process.env.NEXT_PUBLIC_SERVER_URL
  if (configured) {
    return configured.replace(/\/$/, '')
  }
  if (process.env.NODE_ENV === 'production') {
    if (!warned) {
      warned = true
      payload.logger.warn('[atelier] Set serverURL in payload.config.ts: without it, canonical, hreflang, Open Graph URLs and sitemap locations are left out.')
    }
    return ''
  }
  if (request) {
    return new URL(request.url).origin
  }
  const { headers } = await import('next/headers.js')
  const host = (await headers()).get('host')
  return host ? `http://${host}` : ''
}

const absolute = (origin: string, url: null | string | undefined) => {
  const safe = safeUrl(url)
  if (!safe || (!origin && !/^[a-z]+:/i.test(safe))) {
    return undefined
  }
  return /^[a-z]+:/i.test(safe) ? safe : `${origin}${safe.startsWith('/') ? '' : '/'}${safe}`
}

const imageUrl = (image: Seo['shareImage']) => (image && typeof image === 'object' ? image.url : undefined)

/**
 * Head tags for a published page (FR-SEO-02 to FR-SEO-04), ported from Filament's
 * meta partial: title, description, robots, canonical, hreflang with x-default,
 * Open Graph and Twitter. URLs are absolute.
 */
export const pageMetadata = async ({
  locale,
  page,
  payload,
}: {
  locale: string | undefined
  page: { id: number | string } & Record<string, unknown>
  payload: Payload
}): Promise<Metadata> => {
  const atelier = getAtelier(payload.config)!
  const origin = await siteOrigin(payload)
  const { defaultLocale, locales } = localesOf(payload.config)
  const seo = (page.seo ?? {}) as Seo
  const title = seo.metaTitle || (typeof page.title === 'string' ? page.title : '')
  // the AI summary stands in for an empty meta description (FR-AIO-03)
  const description = seo.metaDescription || seo.aiSummary || undefined

  // Every locale the page has a path in, for hreflang (FR-SEO-02). One small read.
  const all = locales.length
    ? ((await payload.findByID({
        id: page.id,
        collection: atelier.collectionSlug,
        depth: 0,
        locale: 'all',
        overrideAccess: false,
        select: { isHome: true, path: true },
      })) as { isHome?: boolean; path?: null | Record<string, null | string> })
    : undefined
  const urlIn = (code: string | undefined) => {
    if (!origin) {
      return undefined
    }
    const path = page.isHome ? '/' : code === locale ? (page.path as null | string) : all?.path?.[code ?? '']
    return path ? `${origin}${encodeURI(localizedPath(path, code, defaultLocale))}` : undefined
  }
  const self = urlIn(locale)
  const languages: Record<string, string> = {}
  for (const { code } of locales) {
    const url = urlIn(code)
    if (url && code) {
      languages[code] = url
    }
  }
  if (locales.length && languages[defaultLocale ?? '']) {
    languages['x-default'] = languages[defaultLocale!]
  }

  // Share image: the page's own, else the site default (FR-SEO-03).
  let image = imageUrl(seo.shareImage)
  if (!image) {
    const site = (await payload.findGlobal({ slug: SITE_SLUG as never, depth: 1, locale: locale as 'all' }).catch(() => null)) as {
      defaultShareImage?: Seo['shareImage']
    } | null
    image = imageUrl(site?.defaultShareImage)
  }
  const ogImage = absolute(origin, image)
  const canonical = absolute(origin, seo.canonical) ?? self

  return {
    ...(origin ? { metadataBase: new URL(origin) } : {}),
    alternates: {
      canonical,
      ...(Object.keys(languages).length > 1 ? { languages } : {}),
      // the Markdown copy, for pages AI tools may read (FR-AIO-04)
      ...(self && !seo.noindex && !seo.aiExclude ? { types: { 'text/markdown': `${origin}/md${new URL(self).pathname.replace(/^\/$/, '')}` } } : {}),
    },
    description,
    openGraph: { type: 'website', description, images: ogImage ? [ogImage] : undefined, locale, title, url: canonical },
    // "index, follow" is what every crawler assumes, so only the opposite is worth a tag.
    ...(seo.noindex ? { robots: { follow: true, index: false } } : {}),
    title: { absolute: title },
    twitter: { card: ogImage ? 'summary_large_image' : 'summary', description, images: ogImage ? [ogImage] : undefined, title },
  }
}
