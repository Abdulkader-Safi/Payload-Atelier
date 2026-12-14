import type { Payload, SanitizedConfig, TypedUser } from 'payload'

import { getAtelier } from '../index.js'

export type LocaleInfo = { code: string | undefined; rtl: boolean }

/** Configured locales, the default first. Empty when the site has no localization (FR-I18N-01). */
export const localesOf = (config: SanitizedConfig) => {
  const l = config.localization
  if (!l) {
    return { defaultLocale: undefined, locales: [] as LocaleInfo[] }
  }
  return {
    defaultLocale: l.defaultLocale,
    locales: l.locales.map((x) => ({ code: x.code, rtl: x.rtl === true })),
  }
}

/**
 * Split URL segments into a locale and a page path. The first segment is a
 * locale only when it names one, so `/services/x` keeps both segments
 * (ported from Filament's PageResolver). Segments arrive URL-encoded for
 * non-Latin slugs.
 */
export const splitPath = (segments: string[] | undefined, codes: string[]) => {
  const parts = (segments ?? []).map((s) => {
    try {
      return decodeURIComponent(s)
    } catch {
      return s
    }
  })
  const locale = parts.length && codes.includes(parts[0]) ? parts.shift() : undefined
  return { locale, parts, path: `/${parts.join('/')}` }
}

export type ResolvedPage =
  | { kind: 'page'; locale: string | undefined; page: { id: number | string } & Record<string, unknown>; rtl: boolean }
  | { kind: 'redirect'; to: string }

/**
 * The lookup behind the public route (FR-RENDER-04): published page by path
 * and locale, else null. Redirects (M7) and type indexes (M6) slot in here.
 * `preview` is for the preview only, after its token checked out: that page's latest draft,
 * found by id because a draft can change its slug, and read with the access of the user who
 * made the token, relations included. Public callers never pass it.
 */
export const resolvePage = async ({
  payload,
  preview,
  segments,
}: {
  payload: Payload
  preview?: { pageId: string; user: TypedUser }
  segments: string[] | undefined
}): Promise<null | ResolvedPage> => {
  const draft = preview !== undefined
  const atelier = getAtelier(payload.config)
  if (!atelier?.enabled) {
    return null
  }
  const { defaultLocale, locales } = localesOf(payload.config)
  const split = splitPath(segments, locales.map((l) => l.code!))

  // The default locale lives at /{slug}; /{default}/{slug} is the same page.
  if (split.locale && split.locale === defaultLocale) {
    // Rebuilt from re-encoded segments: a decoded `%2F%2Fevil.com` must not become `//evil.com`.
    return { kind: 'redirect', to: `/${split.parts.map(encodeURIComponent).join('/')}` }
  }
  const locale = split.locale ?? defaultLocale

  const { docs } = await payload.find({
    collection: atelier.collectionSlug,
    depth: 1,
    draft,
    limit: 1,
    locale: locale as 'all',
    // public: the host's read access with no user; preview: the token maker's access
    overrideAccess: false,
    pagination: false,
    user: preview?.user,
    where: {
      and: [
        // the home page's path is only stored in locales it was saved in
        draft ? { id: { equals: preview.pageId } } : split.path === '/' ? { isHome: { equals: true } } : { path: { equals: split.path } },
        ...(draft ? [] : [{ _status: { equals: 'published' } }]),
      ],
    },
  })
  const page = docs[0] as unknown as ({ id: number | string } & Record<string, unknown>) | undefined
  if (!page) {
    return null
  }
  return { kind: 'page', locale, page, rtl: locales.find((l) => l.code === locale)?.rtl ?? false }
}

/** A page's public URL path in a locale: the default locale has no prefix (FR-I18N-04). */
export const localizedPath = (path: string, locale: string | undefined, defaultLocale: string | undefined) => {
  const prefix = locale && locale !== defaultLocale ? `/${locale}` : ''
  return prefix && path === '/' ? prefix : `${prefix}${path}`
}
