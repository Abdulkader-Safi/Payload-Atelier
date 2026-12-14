import type { Field, SanitizedConfig } from 'payload'
import type { CSSProperties, ReactNode } from 'react'

import type { BlockDefinition, BlockProps, Tokens } from '../options.js'

import { getAtelier } from '../index.js'
import { type Declarations, type Device, DEVICES, deviceValues, sectionCss } from '../lib/responsive.js'
import { tokenVar } from '../lib/tokens.js'
import { PADDING } from '../registry/blocks.js'

type Row = { blockType: string; hidden?: boolean | null; id?: null | string } & Record<string, unknown>

/** Replace token keys with their CSS variable wherever a field is marked `atelierToken` (FR-TOKEN-03). */
export const resolveTokens = (fields: Field[], data: Record<string, unknown>, tokens: Tokens): Record<string, unknown> => {
  const out = { ...data }
  for (const field of fields) {
    if (field.type === 'row' || field.type === 'collapsible') {
      Object.assign(out, resolveTokens(field.fields, out, tokens))
    } else if ('name' in field && field.name in out) {
      const value = out[field.name]
      if (field.custom?.atelierToken) {
        out[field.name] = tokenVar(tokens, value)
      } else if (field.type === 'group' && value && typeof value === 'object') {
        out[field.name] = resolveTokens(field.fields, value as Record<string, unknown>, tokens)
      } else if (field.type === 'array' && Array.isArray(value)) {
        out[field.name] = value.map((item) => resolveTokens(field.fields, item as Record<string, unknown>, tokens))
      }
    }
  }
  return out
}

/** Root-element props: the editor's block id plus shared-control styles (FR-BLOCK-05). */
/**
 * The block's shared props, plus the CSS for its per-device values (FR-RESP-02): shared controls
 * as real properties, a block's own responsive fields as `--atelier-{name}` custom properties.
 * Everything goes in the CSS (none inline), so the media queries can override desktop values.
 */
export const sharedProps = (
  block: BlockDefinition,
  row: Row,
  tokens: Tokens,
  id: string,
  breakpoints: { mobile: number; tablet: number },
  editing = false,
): { css: string; shared: BlockProps['shared'] } => {
  const declarations: Declarations = {}
  const set = (device: Device, prop: string, value: string | undefined) => {
    if (value) {
      ;(declarations[device] ??= {})[prop] = value
    }
  }
  const background = block.supports?.includes('background') ? deviceValues<string>(row.background) : {}
  const padding = block.supports?.includes('padding') ? deviceValues<string>(row.padding) : {}
  for (const device of DEVICES) {
    set(device, 'background-color', tokenVar(tokens, background[device]))
    set(device, 'padding-block', PADDING[String(padding[device])])
  }
  for (const field of block.fields) {
    if ('name' in field && field.custom?.atelierResponsive) {
      const values = deviceValues<unknown>(row[field.name])
      for (const device of DEVICES) {
        const value = values[device]
        set(device, `--atelier-${field.name}`, value == null || value === '' ? undefined : String(value))
      }
    }
  }
    // the preview dims a section on the devices it's hidden on, like Hide, so it stays clickable
  const hidden = { css: editing ? 'opacity:.35' : undefined, devices: Array.isArray(row.hideOn) ? (row.hideOn as Device[]) : [] }
  return { css: sectionCss(id, declarations, breakpoints, hidden), shared: { 'data-atelier-block': id } }
}

const isClientReference = (c: unknown) =>
  typeof c !== 'function' || (c as { $$typeof?: symbol }).$$typeof === Symbol.for('react.client.reference')

export type RenderBlocksProps = {
  config: SanitizedConfig
  editing?: boolean
  locale: string | undefined
  pageId?: number | string
  sections: null | Row[] | undefined
}

/**
 * Renders a page's sections through the registry. Unknown block types render
 * nothing publicly and a warning in the editor (FR-BLOCK-07). A block that
 * throws is caught here on the server, so public pages need no client error
 * boundary: the section is dropped and logged, or shown as an error box in
 * the editor. Errors thrown deeper, in a block's child components, still
 * reach Next's error page.
 */
export const RenderBlocks = async ({ config, editing = false, locale, pageId, sections }: RenderBlocksProps) => {
  const atelier = getAtelier(config)
  if (!atelier || !sections?.length) {
    return null
  }
  const out: ReactNode[] = []
  for (const [index, row] of sections.entries()) {
    const id = row.id ?? String(index)
    if (row.hidden && !editing) {
      continue
    }
    const block = atelier.registry.get(row.blockType)
    if (!block) {
      if (editing) {
        out.push(
          <div data-atelier-block={id} data-atelier-unknown key={id} role="alert">
            Unknown block {row.blockType}: it was removed or renamed in the config, so it won&apos;t show on the live page.
          </div>,
        )
      }
      continue
    }
    const { css, shared } = sharedProps(block, row, atelier.tokens, id, atelier.breakpoints, editing)
    // scoped media queries need no JavaScript; sectionCss strips anything that could close the element
     
    const style = css ? <style dangerouslySetInnerHTML={{ __html: css }} /> : null
    const props: BlockProps = {
      id,
      children: block.allowedChildren?.length ? (
        <RenderBlocks config={config} editing={editing} locale={locale} pageId={pageId} sections={row.children as Row[]} />
      ) : undefined,
      data: resolveTokens(block.fields, row, atelier.tokens),
      editing,
      locale,
      shared,
    }
    if (editing && row.hidden) {
      // the preview keeps hidden sections, dimmed, so the editor can still click them (FR-EDIT-13)
      props.shared = { ...props.shared, style: { ...props.shared.style, opacity: 0.35 } }
    }
    const Component = block.component
    if (isClientReference(Component)) {
      out.push(
        <Section key={id}>
          {style}
          <Component {...props} />
        </Section>,
      )
      continue
    }
    try {
      // Called as a function so a throw lands in this catch instead of Next's error page.
      const rendered = await (Component as (p: BlockProps) => Promise<ReactNode> | ReactNode)(props)
      out.push(
        <Section key={id}>
          {style}
          {rendered}
        </Section>,
      )
    } catch (error) {
      console.error(`[atelier] block "${row.blockType}" on page ${String(pageId)} failed to render`, error)
      if (editing) {
        out.push(
          <div data-atelier-block={id} key={id} role="alert">
            Block {row.blockType} failed to render: {error instanceof Error ? error.message : String(error)}
          </div>,
        )
      }
    }
  }
  return <>{out}</>
}

const Section = ({ children }: { children: ReactNode }) => children
