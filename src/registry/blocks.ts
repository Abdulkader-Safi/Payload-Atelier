import type { Block, Field } from 'payload'

import type { BlockDefinition, Tokens } from '../options.js'

import { DEVICE_OPTIONS, responsiveField } from '../lib/responsive.js'
import { tokenField } from '../lib/tokens.js'

/** Row fields the plugin owns. A block declaring one of these is a config error. */
const RESERVED = new Set(['background', 'blockName', 'blockType', 'children', 'hidden', 'id', 'padding'])

/** Padding presets, resolved against the spacing token (ported from Filament's SharedControls). */
export const PADDING: Record<string, string> = {
  loose: 'var(--atelier-space-section)',
  none: '0',
  normal: 'calc(var(--atelier-space-section) / 1.5)',
  tight: 'calc(var(--atelier-space-section) / 3)',
}

/**
 * Row, collapsible and unnamed tabs don't nest data, so their children sit at
 * the block's top level. Apply `fn` to every field at that level.
 */
const mapTopLevel = (fields: Field[], fn: (field: Field) => Field): Field[] =>
  fields.map((field) => {
    if (field.type === 'row' || field.type === 'collapsible') {
      return { ...field, fields: mapTopLevel(field.fields, fn) }
    }
    if (field.type === 'tabs') {
      return {
        ...field,
        tabs: field.tabs.map((tab) => ('name' in tab && tab.name ? fn(tab as Field) : { ...tab, fields: mapTopLevel(tab.fields, fn) })) as typeof field.tabs,
      }
    }
    return fn(field)
  })

const sharedFields = (supports: BlockDefinition['supports'], tokens: Tokens): Field[] => {
  const fields: Field[] = []
  // both shared controls take a value per device (FR-RESP-01)
  if (supports?.includes('background')) {
    fields.push(responsiveField(tokenField(tokens, 'color', { name: 'background', label: 'Background' }) as { name: string } & Field))
  }
  if (supports?.includes('padding')) {
    fields.push(
      responsiveField({
        name: 'padding',
        type: 'select',
        label: 'Vertical spacing',
        options: Object.keys(PADDING).map((value) => ({ label: value[0].toUpperCase() + value.slice(1), value })),
      }),
    )
  }
  return fields.length ? [{ type: 'collapsible', admin: { initCollapsed: true }, fields, label: 'Section style' }] : []
}

/** Points every `atelierMedia` upload, however deeply nested in arrays and groups, at the media collection. */
const withMedia = (field: Field, media: string): Field => {
  if (field.type === 'upload' && field.custom?.atelierMedia) {
    return { ...field, relationTo: media } as Field
  }
  return 'fields' in field && Array.isArray(field.fields) ? ({ ...field, fields: field.fields.map((f) => withMedia(f, media)) } as Field) : field
}

/** One block definition as a Payload block config: the form, the stored shape and the GraphQL type. */
export const toPayloadBlock = (block: BlockDefinition, tokens: Tokens, mediaCollection = 'media'): Block => {
  const translated = new Set(block.translated ?? [])
  const defaults = (block.defaults ?? {}) as Record<string, unknown>
  const seen = new Set<string>()

  const fields = mapTopLevel(block.fields, (field) => {
    if (!('name' in field)) {
      return field
    }
    if (RESERVED.has(field.name)) {
      throw new Error(`[atelier] block "${block.slug}": field name "${field.name}" is reserved`)
    }
    seen.add(field.name)
    const next = { ...field } as { defaultValue?: unknown; localized?: boolean } & Field
    if (translated.has(field.name)) {
      next.localized = true
    }
    if (field.name in defaults && next.defaultValue === undefined) {
      const value = defaults[field.name]
      // A translated default fills the default locale only. Written into every
      // locale on save, it would hide the fallback to the default (FR-I18N-04).
      next.defaultValue = translated.has(field.name)
        ? ({ locale, req }: { locale?: string; req: { payload: { config: { localization: { defaultLocale: string } | false } } } }) => {
            const l = req.payload.config.localization
            return !l || !locale || locale === l.defaultLocale ? value : undefined
          }
        : value
    }
    return withMedia(next as Field, mediaCollection)
  })

  for (const name of translated) {
    if (!seen.has(name)) {
      throw new Error(`[atelier] block "${block.slug}": translated field "${name}" doesn't exist`)
    }
  }

  return {
    slug: block.slug,
    admin: {
      custom: {
        atelier: {
          category: block.category,
          icon: block.icon,
          labelField: block.labelField,
          supports: block.supports ?? [],
        },
      },
    },
    fields: [
      { name: 'hidden', type: 'checkbox', defaultValue: false, label: 'Hidden' },
      // per device, beside Hide which removes the section everywhere (FR-RESP-04)
      { name: 'hideOn', type: 'select', hasMany: true, label: 'Hide on', options: [...DEVICE_OPTIONS] },
      ...sharedFields(block.supports, tokens),
      ...fields,
    ],
    labels: { plural: block.label, singular: block.label },
  }
}

/**
 * Every registered block as a Payload block. A block with `allowedChildren` gets a
 * `children` blocks field holding those types (FR-BLOCK-10). Not localized, like `sections`.
 */
export const toPayloadBlocks = (registry: Map<string, BlockDefinition>, tokens: Tokens, mediaCollection?: string): Block[] => {
  const plain = new Map([...registry].map(([slug, block]) => [slug, toPayloadBlock(block, tokens, mediaCollection)]))
  return [...registry.values()].map((block) => {
    const base = plain.get(block.slug)!
    if (!block.allowedChildren?.length) {
      return base
    }
    const blocks = block.allowedChildren.map((slug) => {
      const child = plain.get(slug)
      if (!child) {
        throw new Error(`[atelier] block "${block.slug}": allowed child "${slug}" isn't a registered block`)
      }
      // ponytail: children don't nest further (one level), so a columns block can't recurse forever.
      return child
    })
    return { ...base, fields: [...base.fields, { name: 'children', type: 'blocks', blocks }] }
  })
}

/** Apply component overrides and reject duplicate keys. */
export const buildRegistry = (
  blocks: BlockDefinition[],
  overrides: Record<string, BlockDefinition['component']> = {},
): Map<string, BlockDefinition> => {
  const registry = new Map<string, BlockDefinition>()
  for (const block of blocks) {
    if (registry.has(block.slug)) {
      throw new Error(`[atelier] two blocks use the key "${block.slug}"`)
    }
    registry.set(block.slug, overrides[block.slug] ? { ...block, component: overrides[block.slug] } : block)
  }
  return registry
}
