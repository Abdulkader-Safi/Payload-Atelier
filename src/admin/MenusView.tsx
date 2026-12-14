import type { DocumentViewServerProps } from 'payload'

import type { StoredMenuItem } from '../globals/menus.js'

import { MENUS_SLUG } from '../globals/menus.js'
import { getAtelier } from '../index.js'
import { MenusClient } from './MenusClient.js'

const text = (label: Record<string, string> | string | undefined, language: string, fallback: string) =>
  !label ? fallback : typeof label === 'string' ? label : (label[language] ?? Object.values(label)[0] ?? fallback)

/** Replaces the menus global's edit view with a tree per location (FR-MENU-02). */
export async function MenusView({ initPageResult }: DocumentViewServerProps) {
  const { permissions, req } = initPageResult
  const { config } = req.payload
  const atelier = getAtelier(config)!
  const language = req.i18n.language
  // edit what this locale holds, not the fallback, or saving copies English into Arabic
  const menus = (await req.payload.findGlobal({ slug: MENUS_SLUG as never, depth: 0, fallbackLocale: false as never, locale: req.locale as never, overrideAccess: false, req })) as {
    locations?: Record<string, StoredMenuItem[] | undefined>
  }
  const { docs } = await req.payload.find({
    collection: atelier.collectionSlug,
    depth: 0,
    draft: true,
    limit: 1000,
    locale: req.locale as never,
    overrideAccess: false,
    pagination: false,
    req,
    select: { path: true, title: true },
    sort: 'path',
  })
  const locations = Object.entries(atelier.options.menus ?? {}).map(([key, l]) => ({ depth: l.depth ?? 1, key, label: text(l.label, language, key) }))
  return (
    <MenusClient
      canSave={Boolean(permissions.globals?.[MENUS_SLUG]?.update)}
      initial={Object.fromEntries(locations.map((l) => [l.key, menus.locations?.[l.key] ?? []]))}
      locale={req.locale ?? undefined}
      locales={(config.localization ? config.localization.locales : []).map((l) => ({ code: l.code, label: text(l.label as never, language, l.code) }))}
      locations={locations}
      pages={(docs as { id: number | string; path?: string; title?: string }[]).map((d) => ({ id: d.id, label: `${d.title || 'Untitled'} (${d.path || '/'})` }))}
      savePath={`/globals/${MENUS_SLUG}`}
    />
  )
}
