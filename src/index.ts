import type { Config, SanitizedConfig } from 'payload'

import { pagesCollection } from './collections/pages.js'
import { previewLinkEndpoint } from './endpoints/previewLink.js'
import { publishEndpoints } from './endpoints/publish.js'
import { menusGlobal } from './globals/menus.js'
import { siteGlobal } from './globals/site.js'
import { type AtelierOptions, type ResolvedOptions, resolveOptions } from './options.js'

export { defaultBlocks } from './blocks/index.js'
export { getMenu, type MenuItem } from './globals/menus.js'
export { type Responsive, responsiveField } from './lib/responsive.js'
export { safeUrl } from './lib/safe-url.js'
export type {
  AtelierOptions,
  BlockDefinition,
  BlockProps,
  LayoutDefinition,
  LayoutProps,
  PageTypeDefinition,
  SharedControl,
  Tokens,
} from './options.js'
export { defineBlock, defineLayout, definePageType } from './options.js'
export { type JsonNode, nodeId, plainText, question } from './schema/graph.js'

/** The resolved options, from a built Payload config. Server only: `custom` never reaches the client. */
export const getAtelier = (config: Config | SanitizedConfig): ResolvedOptions | undefined =>
  config.custom?.atelier as ResolvedOptions | undefined

export const atelier =
  (options: AtelierOptions = {}) =>
  (config: Config): Config => {
    const resolved = resolveOptions(options)
    // Upload fields (share image, logo) need the media collection; a site without one still works.
    const hasMedia = (config.collections ?? []).some((c) => c.slug === resolved.mediaCollection)
    // A site that runs Payload jobs (on autoRun or its own cron) can schedule publishing (FR-PUB-07).
    const menus = menusGlobal(resolved)
    const hasJobs = Boolean(config.jobs?.autoRun || config.jobs?.tasks?.length || config.jobs?.workflows?.length)

    // Collections and fields are added whether or not the plugin is enabled,
    // so turning it off generates no migration (FR-INSTALL-05). Views,
    // endpoints and public routes check `enabled`.
    return {
      ...config,
      admin: {
        ...config.admin,
        components: {
          ...config.admin?.components,
          views: {
            ...config.admin?.components?.views,
            ...(resolved.enabled
              ? { atelierEditor: { Component: '@binafold/payload-atelier/rsc#AtelierEditorView', path: '/atelier/:collection/:id' } }
              : {}),
          },
        },
      },
      collections: [...(config.collections ?? []), pagesCollection(resolved, hasMedia, hasJobs)],
      custom: { ...config.custom, atelier: resolved },
      endpoints: [...(config.endpoints ?? []), ...(resolved.enabled ? [...publishEndpoints(resolved), previewLinkEndpoint(resolved)] : [])],
      globals: [...(config.globals ?? []), siteGlobal(resolved, hasMedia), ...(menus ? [menus] : [])],
    }
  }
