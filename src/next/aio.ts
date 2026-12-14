import type { SanitizedConfig } from 'payload'

import { connection } from 'next/server.js'
import { getPayload } from 'payload'

import { SITE_SLUG } from '../globals/site.js'
import { getAtelier } from '../index.js'
import { fallbackMarkdown, mdText, mdUrl } from '../lib/markdown.js'
import { resolveTokens } from '../rsc/RenderBlocks.js'
import { localizedPath, resolvePage } from '../rsc/resolvePage.js'
import { siteOrigin } from './metadata.js'

type Config = Promise<SanitizedConfig> | SanitizedConfig

type AioDoc = {
  path?: null | string
  seo?: { aiExclude?: boolean | null; aiSummary?: null | string; metaDescription?: null | string; metaTitle?: null | string; noindex?: boolean | null }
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
      out.push(`- [${line(p.title) || line(p.path)}](${mdUrl(url)})${summary ? `: ${summary}` : ''}`)
    }
    out.push('')
  }
  return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}

type MdRow = { blockType?: string; children?: MdRow[]; hidden?: boolean } & Record<string, unknown>

/** The visible blocks as Markdown, nested children included (FR-AIO-04). */
const blocksToMarkdown = (config: SanitizedConfig, rows: MdRow[] = [], locale: string | undefined): string[] => {
  const atelier = getAtelier(config)!
  return rows.flatMap((row) => {
    const block = row.hidden ? undefined : atelier.registry.get(row.blockType ?? '')
    if (!block) {
      return []
    }
    const data = resolveTokens(block.fields, row, atelier.tokens)
    const own = block.toMarkdown ? block.toMarkdown({ data, locale }) : fallbackMarkdown(block, data)
    return [own, ...blocksToMarkdown(config, row.children, locale)].filter((s) => s?.trim())
  })
}

/**
 * `/md/{path}` and `/md/{locale}/{path}`: a published page as Markdown, built from the same
 * block data as the page (FR-AIO-04). Noindex and opted-out pages are a 404, like drafts.
 * For `app/(frontend)/md/[[...path]]/route.ts`.
 */
export const atelierMarkdown = (config: Config) => async (_request: Request, { params }: { params: Promise<{ path?: string[] }> }) => {
  await connection()
  const payload = await getPayload({ config })
  const segments = ((await params).path ?? []).map((s) => decodeURIComponent(s))
  const resolved = await resolvePage({ payload, segments })
  if (resolved?.kind === 'redirect') {
    return Response.redirect(new URL(`/md${resolved.to}`, _request.url), 308)
  }
  const page = resolved?.page as ({ sections?: MdRow[] } & AioDoc) | undefined
  if (!page || page.seo?.noindex || page.seo?.aiExclude) {
    return new Response('Not found', { status: 404 })
  }
  const parts = [`# ${mdText(page.seo?.metaTitle || page.title)}`]
  if (page.seo?.aiSummary) {
    parts.push(`> ${mdText(page.seo.aiSummary)}`)
  }
  parts.push(...blocksToMarkdown(payload.config, page.sections, resolved!.kind === 'page' ? resolved!.locale : undefined))
  return new Response(`${parts.join('\n\n')}\n`, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } })
}
