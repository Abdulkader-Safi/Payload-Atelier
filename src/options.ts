import type { Access, CollectionSlug, Field, FieldAccess, Payload } from 'payload'
import type { ComponentType, CSSProperties, ReactNode } from 'react'

import { mergeTokens } from './lib/tokens.js'
import { buildRegistry } from './registry/blocks.js'

/** Shared section controls a block can opt into (FR-BLOCK-05). */
export type SharedControl = 'background' | 'padding'

/** A label in one string, or one string per admin language. */
export type Label = Record<string, string> | string

/** What every block component receives (FR-BLOCK-06). */
export type BlockProps<TData = Record<string, unknown>> = {
  children?: ReactNode
  /** Fields collapsed to the current locale, fallback applied, token references resolved. */
  data: TData
  /** True inside the editor preview. */
  editing: boolean
  id: string
  locale: string | undefined
  /** Spread on the block's root element: the editor's block id plus shared-control styles. */
  shared: {
    className?: string
    'data-atelier-block': string
    style?: CSSProperties
  }
}

export type BlockDefinition<TData = any> = {
  /** Block keys allowed as children (FR-BLOCK-10). Children render through `children`. */
  allowedChildren?: string[]
  category?: string
  component: ComponentType<BlockProps<TData>>
  /** Values a new row starts with (FR-BLOCK-04). */
  defaults?: Partial<TData>
  /** Standard Payload fields (FR-BLOCK-02). */
  fields: Field[]
  icon?: string
  label: Label
  /** The field whose value labels the row in the editor's section list. */
  labelField?: string
  /** Registry key, also the Payload block slug. Namespace third-party blocks: `acme-pricing`. */
  slug: string
  /** JSON-LD nodes the block adds to the page graph (M8). */
  structuredData?: (args: { data: TData; locale: string | undefined; url: string }) => Record<string, unknown>[]
  supports?: SharedControl[]
  /** Picture of the block for the editor's picker: an image URL, a public path or a data URI (FR-EDIT-09). */
  thumbnail?: string
  /** The block as Markdown for the `/md` copies (FR-AIO-04). Without it, the block's text fields are used. */
  toMarkdown?: (args: { data: TData; locale: string | undefined }) => string
  /** Top-level field names stored per locale (FR-BLOCK-03). The rest are shared. */
  translated?: string[]
}

export type PageTypeDefinition = {
  /** Block keys this type may use; all registered blocks when unset (FR-TYPE-06). */
  allowedBlocks?: string[]
  /** Fields shown on listing cards (M6). */
  card?: { image?: string; summary?: string }
  fields?: Field[]
  /** Replaces the default type index page (M6). */
  indexComponent?: ComponentType<{ locale: string | undefined; pages: unknown[] }>
  labels: { plural: Label; singular: Label }
  /** Path segment before the slug, e.g. `services` gives `/services/{slug}`. */
  prefix?: string
  schemaType?: string
  slug: string
  /** Sections a new page of this type starts with. */
  starterSections?: { [field: string]: unknown; blockType: string }[]
  translated?: string[]
}

export type LayoutProps = {
  children: ReactNode
  locale: string | undefined
  page: Record<string, unknown>
  preview: boolean
}

export type LayoutDefinition = {
  component: ComponentType<LayoutProps>
  label: Label
}

/** Design tokens: group, then name, then CSS value (FR-TOKEN-01). */
export type Tokens = Record<string, Record<string, string>>

export type SitemapEntry = { lastModified?: Date | string; url: string }

export type SitemapSource = (args: { locale: string | undefined; payload: Payload }) => Promise<SitemapEntry[]>

export type AtelierOptions = {
  access?: {
    create?: Access
    delete?: Access
    /** Edit the menus global. Defaults to `publish`, since a menu save is live; then any admin-panel user. */
    menus?: Access
    /** Publish and unpublish. Defaults to the `update` rule. */
    publish?: Access
    read?: Access
    /** Edit the site details global. */
    site?: Access
    update?: Access
  }
  /** More AI crawlers for the Site details block list, e.g. `{ label: 'Example AI', token: 'ExampleBot' }`. */
  aiCrawlers?: { label: string; token: string }[]
  blocks?: BlockDefinition[]
  /** Slug of the pages collection. */
  collectionSlug?: string
  /** Layout key used when a page has none or names one that no longer exists. */
  defaultLayout?: string
  /**
   * Turn the plugin off without dropping its collections or fields, so the
   * database schema and migrations stay stable (FR-INSTALL-05).
   */
  enabled?: boolean
  layouts?: Record<string, LayoutDefinition>
  /** Upload collection used by bundled blocks and SEO fields. */
  mediaCollection?: string
  /** Menu locations, e.g. `{ main: { label: 'Main', depth: 2 } }`. */
  menus?: Record<string, { depth?: number; label: Label }>
  /** Replace a bundled block's component by its key. */
  overrides?: Record<string, ComponentType<BlockProps<any>>>
  pageTypes?: PageTypeDefinition[]
  preview?: {
    /** Share link lifetime in seconds. */
    linkExpiry?: number
    /** Preview widths in pixels for the width switcher. */
    widths?: number[]
  }
  rawHtml?: { access?: FieldAccess; enabled?: boolean }
  /** Widest viewport, in pixels, that gets the tablet and the mobile values (FR-RESP-02). Default 1024 and 767. */
  responsive?: { breakpoints?: { mobile?: number; tablet?: number } }
  revisions?: { keep?: number }
  sitemap?: { sources?: SitemapSource[] }
  /** Override single tokens; the rest keep their defaults. */
  tokens?: Partial<Record<string, Record<string, string>>>
}

export type ResolvedOptions = {
  blocks: BlockDefinition[]
  breakpoints: { mobile: number; tablet: number }
  collectionSlug: CollectionSlug
  defaultLayout: string
  enabled: boolean
  layouts: Record<string, LayoutDefinition>
  linkExpiry: number
  mediaCollection: string
  options: AtelierOptions
  registry: Map<string, BlockDefinition>
  revisionsKeep: number
  tokens: Tokens
  widths: number[]
}

/** Used when the host registers no layouts: the blocks with nothing around them. */
const bareLayout: LayoutDefinition = { component: ({ children }) => children, label: 'Default' }

export const resolveOptions = (options: AtelierOptions): ResolvedOptions => {
  const layouts = options.layouts && Object.keys(options.layouts).length ? options.layouts : { default: bareLayout }
  if (options.defaultLayout && !layouts[options.defaultLayout]) {
    throw new Error(`[atelier] defaultLayout "${options.defaultLayout}" is not one of: ${Object.keys(layouts).join(', ')}`)
  }
  const breakpoints = { mobile: options.responsive?.breakpoints?.mobile ?? 767, tablet: options.responsive?.breakpoints?.tablet ?? 1024 }
  if (!(breakpoints.mobile < breakpoints.tablet)) {
    throw new Error(`[atelier] responsive.breakpoints.mobile (${breakpoints.mobile}) must be smaller than tablet (${breakpoints.tablet})`)
  }
  return {
    blocks: options.blocks ?? [],
    breakpoints,
    // A plain string in this package, a union of the host's slugs once it generates types.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
    collectionSlug: (options.collectionSlug ?? 'atelier-pages') as CollectionSlug,
    defaultLayout: options.defaultLayout ?? Object.keys(layouts)[0],
    enabled: options.enabled !== false,
    layouts,
    linkExpiry: options.preview?.linkExpiry ?? 24 * 60 * 60,
    mediaCollection: options.mediaCollection ?? 'media',
    options,
    registry: buildRegistry(options.blocks ?? [], options.overrides),
    revisionsKeep: options.revisions?.keep ?? 20,
    tokens: mergeTokens(options.tokens as Partial<Tokens>),
    widths: options.preview?.widths ?? [1280, 820, 390],
  }
}

export const defineBlock = <TData = Record<string, unknown>>(block: BlockDefinition<TData>) => block
export const definePageType = (pageType: PageTypeDefinition) => pageType
export const defineLayout = (layout: LayoutDefinition) => layout

/** The page's layout, or the default when its key was removed from the config (FR-LAYOUT-03). */
export const layoutFor = (resolved: ResolvedOptions, key: unknown): LayoutDefinition =>
  resolved.layouts[String(key)] ?? resolved.layouts[resolved.defaultLayout]
