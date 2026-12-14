import type { SanitizedConfig } from 'payload'

import { connection } from 'next/server.js'
import { getPayload } from 'payload'

import { SITE_SLUG } from '../globals/site.js'
import { getAtelier } from '../index.js'
import { localizedPath } from '../rsc/resolvePage.js'
import { siteOrigin } from './metadata.js'

type Config = Promise<SanitizedConfig> | SanitizedConfig

type AioDoc = {
  path?: null | string
  seo?: { aiExclude?: boolean | null; aiSummary?: null | string; metaDescription?: null | string; noindex?: boolean | null }
  title?: null | string
}

/** One line of Markdown: no newlines, and no brackets that would break the link syntax. */
const line = (text: null | string | undefined) => (text ?? '').replace(/\s+/g, ' ').replace(/[[\]]/g, '').trim()

/**
 * Published, indexable pages AI tools may use, in one locale (FR-AIO-01, FR-AIO-02).
 * The host's read access applies, as on the pages themselves.
 */
export const aiPages = async (config: SanitizedConfig, locale: string | undefined) => {
  const payload = await getPayload({ config })
  const atelier = getAtelier(config)!
  const { docs } = await payload.find({
    collection: atelier.collectionSlug,
    depth: 0,
    locale: locale as 'all',
    overrideAccess: false,
    pagination: false,
    select: { path: true, seo: { aiExclude: true, aiSummary: true, metaDescription: true, noindex: true }, title: true },
    sort: 'path',
    where: { _status: { equals: 'published' } },
  })
  // filtered here, not in the query: "not true" skips empty values on some adapters
  return (docs as AioDoc[]).filter((d) => d.path && !d.seo?.noindex && !d.seo?.aiExclude)
}

/**
 * `/llms.txt` (llmstxt.org): the site's name and description, then each locale's pages
 * with their link and AI summary. Per request, like the sitemap. For
 * `app/(frontend)/llms.txt/route.ts`.
 */
export const atelierLlms = (config: Config) => async (request: Request) => {
  await connection()
  const payload = await getPayload({ config })
  const atelier = getAtelier(payload.config)
  if (!atelier?.enabled) {
    return new Response('Not found', { status: 404 })
  }
  const origin = await siteOrigin(payload, request)
  const l = payload.config.localization
  const locales = l ? l.locales.map((x) => ({ code: x.code as string | undefined, label: typeof x.label === 'string' ? x.label : x.code })) : [{ code: undefined, label: 'Pages' }]
  const defaultLocale = l ? l.defaultLocale : undefined

  const site = (await payload.findGlobal({ slug: SITE_SLUG as never, depth: 0, locale: defaultLocale as 'all' }).catch(() => null)) as {
    description?: null | string
    name?: null | string
  } | null

  const out = [`# ${line(site?.name) || 'Site'}`, '']
  if (site?.description) {
    out.push(`> ${line(site.description)}`, '')
  }
  for (const { code, label } of locales) {
    const pages = await aiPages(payload.config, code)
    if (!pages.length) {
      continue
    }
    out.push(`## ${line(label)}`, '')
    for (const p of pages) {
      const url = `${origin}${encodeURI(localizedPath(p.path!, code, defaultLocale))}`
      const summary = line(p.seo?.aiSummary || p.seo?.metaDescription)
      out.push(`- [${line(p.title) || p.path}](${url})${summary ? `: ${summary}` : ''}`)
    }
    out.push('')
  }
  return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
