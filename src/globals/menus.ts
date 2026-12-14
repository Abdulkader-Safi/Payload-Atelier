import type { ArrayField, Field, GlobalConfig, Payload, SanitizedConfig } from 'payload'

import { getPayload } from 'payload'

import type { ResolvedOptions } from '../options.js'

import { isAdminUser } from '../collections/pages.js'
import { safeUrl, urlField } from '../lib/safe-url.js'
import { localesOf, localizedPath } from '../rsc/resolvePage.js'

export const MENUS_SLUG = 'atelier-menus'

/** One menu entry, as stored. `children` exists down to the location's depth. */
export type StoredMenuItem = {
  children?: null | StoredMenuItem[]
  hidden?: boolean | null
  id?: null | string
  label?: null | string
  linkType?: 'page' | 'url' | null
  newTab?: boolean | null
  page?: null | number | Record<string, unknown> | string
  url?: null | string
}

/** One menu entry, ready to render: hidden items and dead links are gone (FR-MENU-04). */
export type MenuItem = { children: MenuItem[]; href: string; label: string; newTab: boolean }

/** A location's items, with `children` nested `depth` more levels (FR-MENU-01). */
const items = (resolved: ResolvedOptions, name: string, depth: number, dbName: string): ArrayField => ({
  name,
  type: 'array',
  dbName,
  fields: [
    { name: 'label', type: 'text', localized: true, required: true },
    {
      name: 'linkType',
      type: 'radio',
      defaultValue: 'page',
      options: [
        { label: 'A page', value: 'page' },
        { label: 'A web address', value: 'url' },
      ],
    },
    {
      name: 'page',
      type: 'relationship',
      admin: { condition: (_, row) => row?.linkType !== 'url' },
      relationTo: resolved.collectionSlug,
    },
    urlField({ name: 'url', admin: { condition: (_, row) => row?.linkType === 'url' }, localized: true }),
    { name: 'newTab', type: 'checkbox', label: 'Open in a new tab' },
    { name: 'hidden', type: 'checkbox', label: 'Hidden' },
    ...(depth > 0 ? [items(resolved, 'children', depth - 1, `${dbName}_c`)] : []),
  ] as Field[],
})

/**
 * Menus live in one global, a group per declared location. The arrays aren't localized and
 * their labels and URLs are, so every locale shares one menu structure, like `sections`.
 * Menus have no draft: a save is live (FR-MENU-02).
 */
export const menusGlobal = (resolved: ResolvedOptions): GlobalConfig | null => {
  const locations = Object.entries(resolved.options.menus ?? {})
  if (!locations.length) {
    return null
  }
  return {
    slug: MENUS_SLUG,
    // a menu save is live, so editing follows the publish rule unless access.menus says otherwise.
    // not public: stored items include hidden ones and links to unpublished pages; getMenu filters them
    access: { read: isAdminUser, update: resolved.options.access?.menus ?? resolved.options.access?.publish ?? isAdminUser },
    admin: {
      components: { views: { edit: { root: { Component: '@binafold/payload-atelier/rsc#MenusView' } } } },
      group: 'Atelier',
    },
    fields: [
      {
        name: 'locations',
        type: 'group',
        fields: locations.map(([key, location]) => ({ ...items(resolved, key, location.depth ?? 1, `menu_${key}`), label: location.label })),
      },
    ],
    label: 'Menus',
  }
}

const resolve = (list: null | StoredMenuItem[] | undefined, locale: string | undefined, defaultLocale: string | undefined): MenuItem[] =>
  (list ?? []).flatMap((item): MenuItem[] => {
    if (item.hidden || !item.label) {
      return []
    }
    let href: null | string = null
    if (item.linkType === 'url') {
      href = safeUrl(item.url) // checked again at render, not only on save (FR-MENU-05)
    } else if (item.page && typeof item.page === 'object' && item.page._status === 'published') {
      // the page's current path, so renaming a slug moves the link too (FR-MENU-03)
      href = localizedPath(item.page.isHome ? '/' : String(item.page.path ?? '/'), locale, defaultLocale)
    }
    return href ? [{ children: resolve(item.children, locale, defaultLocale), href, label: item.label, newTab: Boolean(item.newTab) }] : []
  })

/**
 * A location's menu for a locale, for any server component (FR-MENU-04). Links to pages that
 * aren't published are left out; an item whose link is gone takes its children with it.
 */
export const getMenu = async (source: Payload | Promise<SanitizedConfig> | SanitizedConfig, location: string, locale?: string): Promise<MenuItem[]> => {
  const payload = 'collections' in source && 'db' in source ? (source as Payload) : await getPayload({ config: source as Promise<SanitizedConfig> | SanitizedConfig })
  if (!payload.globals.config.some((g) => (g.slug) === MENUS_SLUG)) {
    return []
  }
  const collection = payload.config.custom?.atelier?.collectionSlug as string
  const menus = (await payload.findGlobal({
    slug: MENUS_SLUG as never,
    depth: 1,
    locale: locale as never,
    // getMenu is the public view: it reads everything, then drops hidden items and unpublished pages
    overrideAccess: true,
    // only what a link needs, not every page's sections
    populate: { [collection]: { _status: true, isHome: true, path: true } } as never,
  })) as {
    locations?: Record<string, StoredMenuItem[] | undefined>
  }
  return resolve(menus.locations?.[location], locale, localesOf(payload.config).defaultLocale)
}
