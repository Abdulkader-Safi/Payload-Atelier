import type { Field } from 'payload'

import type { BlockDefinition } from '../options.js'

import { safeUrl } from './safe-url.js'

type LexNode = { children?: LexNode[]; fields?: { url?: string }; format?: number | string; listType?: string; root?: LexNode; tag?: string; text?: string; type?: string; url?: string }

const escape = (value: unknown) => String(value ?? '').replace(/([\\`*_[\]#<>|])/g, '\\$1')

/**
 * A URL as a Markdown link destination. Whitespace, brackets and backslashes are percent-encoded,
 * so a value like `/a) [x](https://evil.test` can't close the link and start another.
 */
export const mdUrl = (url: string) => url.replace(/[\s()<>\\]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`)

/** One line of Markdown text: Markdown syntax characters escaped, ends trimmed. */
export const mdText = (value: unknown) => escape(value).trim()

const inline = (nodes: LexNode[] = []): string =>
  nodes
    .map((n) => {
      if (n.type === 'linebreak') {
        return '  \n'
      }
      if (typeof n.text === 'string') {
        const f = typeof n.format === 'number' ? n.format : 0
        let t = escape(n.text)
        if (t && f & 16) {t = `\`${n.text}\``}
        if (t && f & 1) {t = `**${t}**`}
        if (t && f & 2) {t = `_${t}_`}
        return t
      }
      if (n.type === 'link' || n.type === 'autolink') {
        const href = safeUrl(n.fields?.url ?? n.url)
        const label = inline(n.children)
        return href ? `[${label}](${mdUrl(href)})` : label
      }
      return inline(n.children)
    })
    .join('')

/** Lexical rich text as Markdown: headings, paragraphs, lists, quotes and links. */
export const lexicalToMarkdown = (value: unknown): string => {
  const root = (value as LexNode | null)?.root
  if (!root) {
    return ''
  }
  const block = (n: LexNode, depth = 0): string => {
    switch (n.type) {
      case 'heading':
        return `${'#'.repeat(Math.min(6, Number(n.tag?.slice(1)) || 2))} ${inline(n.children)}`
      case 'horizontalrule':
        return '---'
      case 'list':
        return (n.children ?? [])
          .map((item, i) => {
            const nested = (item.children ?? []).filter((c) => c.type === 'list')
            const text = inline((item.children ?? []).filter((c) => c.type !== 'list'))
            const line = `${'  '.repeat(depth)}${n.listType === 'number' ? `${i + 1}.` : '-'} ${text}`
            return [line, ...nested.map((l) => block(l, depth + 1))].filter(Boolean).join('\n')
          })
          .join('\n')
      case 'quote':
        return `> ${inline(n.children)}`
      default:
        return inline(n.children)
    }
  }
  return (root.children ?? [])
    .map((n) => block(n))
    .filter((s) => s.trim())
    .join('\n\n')
}

/**
 * A block's Markdown when it has no `toMarkdown` (FR-AIO-04): its label field as a heading,
 * then its other text, textarea and rich text fields in order. Nested groups and rows are walked.
 */
export const fallbackMarkdown = (block: BlockDefinition, data: Record<string, unknown>): string => {
  const out: string[] = []
  const label = block.labelField
  if (label && data[label]) {
    out.push(`## ${mdText(data[label])}`)
  }
  const walk = (fields: Field[], values: Record<string, unknown>) => {
    for (const f of fields) {
      // Payload adds a hidden `id` to array rows when it sanitizes the config
      if (('name' in f && (f.name === label || f.name === 'id')) || (f.admin as { disabled?: boolean; hidden?: boolean } | undefined)?.hidden || (f.admin as { disabled?: boolean } | undefined)?.disabled) {
        continue
      }
      if ((f.type === 'row' || f.type === 'collapsible') && 'fields' in f) {
        walk(f.fields, values)
      } else if (f.type === 'group' && 'name' in f && f.name) {
        walk(f.fields, (values[f.name] ?? {}) as Record<string, unknown>)
      } else if (f.type === 'array' && 'name' in f) {
        for (const item of (values[f.name] ?? []) as Record<string, unknown>[]) {
          walk(f.fields, item)
        }
      } else if ((f.type === 'text' || f.type === 'textarea') && 'name' in f && values[f.name] && !f.custom?.atelierUrl) {
        out.push(mdText(values[f.name]))
      } else if (f.type === 'richText' && 'name' in f) {
        out.push(lexicalToMarkdown(values[f.name]))
      }
    }
  }
  walk(block.fields, data)
  return out.filter(Boolean).join('\n\n')
}
