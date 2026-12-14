// Ported from Filament Atelier's Schema/Graph.php.

export type JsonNode = Record<string, unknown>

const isObject = (v: unknown): v is JsonNode => typeof v === 'object' && v !== null && !Array.isArray(v)

const empty = (v: unknown) => v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0) || (isObject(v) && Object.keys(v).length === 0)

const typeOnly = (v: unknown) => isObject(v) && Object.keys(v).length === 1 && '@type' in v

/**
 * Drop empty values, recursively. `0` and `false` stay: a price of zero is a fact.
 * A nested node left holding only its `@type` says nothing (a Person with no name),
 * so it goes too; a bare `@id` is a reference, the point of a graph, so it stays.
 */
export const prune = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(prune).filter((v) => !empty(v) && !typeOnly(v))
  }
  if (!isObject(value)) {
    return value
  }
  const out: JsonNode = {}
  for (const [key, raw] of Object.entries(value)) {
    let v = prune(raw)
    if (typeOnly(v)) {
      v = undefined
    }
    if (!empty(v)) {
      out[key] = v
    }
  }
  return out
}

/** A node, or null when it carries nothing but its own bookkeeping (`@type`, `@id`). */
export const node = (input: JsonNode): JsonNode | null => {
  const n = prune(input) as JsonNode
  const keys = Object.keys(n).filter((k) => k !== '@type' && k !== '@id')
  return keys.length ? n : null
}

/**
 * Merge a node into one already in the graph: lists concatenate (two FAQ blocks give one
 * FAQPage with all questions), objects merge, anything else takes the later value.
 */
const merge = (existing: JsonNode, incoming: JsonNode): JsonNode => {
  const out = { ...existing }
  for (const [key, value] of Object.entries(incoming)) {
    const current = out[key]
    out[key] =
      Array.isArray(current) && Array.isArray(value)
        ? [...current, ...value]
        : isObject(current) && isObject(value)
          ? merge(current, value)
          : value
  }
  return out
}

/** One JSON-LD `@graph` per page: nodes reference each other by `@id` instead of repeating. */
export class Graph {
  private nodes = new Map<string, JsonNode>()

  /** Add a node; the same `@id` again merges into the first. Empty nodes are dropped. */
  add(input: JsonNode): this {
    const n = node(input)
    if (!n) {
      return this
    }
    const id = typeof n['@id'] === 'string' ? n['@id'] : `#node-${this.nodes.size}`
    const current = this.nodes.get(id)
    this.nodes.set(id, current ? merge(current, n) : n)
    return this
  }

  has(id: string) {
    return this.nodes.has(id)
  }

  isEmpty() {
    return this.nodes.size === 0
  }

  /**
   * JSON safe inside a `<script>` element. The escaping is a security boundary: a client
   * typing `</script>` into a heading would otherwise close the element. Non-ASCII text
   * (Arabic) stays as is, as in Filament.
   */
  toJson() {
    return JSON.stringify(this.toObject())
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026')
      .replace(/'/g, '\\u0027')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029')
  }

  toObject() {
    return { '@context': 'https://schema.org', '@graph': [...this.nodes.values()] }
  }
}

/** `{url}#{fragment}`, the `@id` convention every node on a page shares. */
export const nodeId = (url: string, fragment: string) => `${url.replace(/\/$/, '')}#${fragment}`

/** Plain text from a string or Lexical rich text, tags and markup removed. */
export const plainText = (value: unknown): string => {
  if (typeof value === 'string') {
    return value.replace(/<[^>]*>/g, '').trim()
  }
  const walk = (n: unknown): string => {
    if (!n || typeof n !== 'object') {
      return ''
    }
    const o = n as { children?: unknown[]; root?: unknown; text?: string; type?: string }
    if (o.root) {
      return walk(o.root)
    }
    if (typeof o.text === 'string') {
      return o.text
    }
    const inner = (o.children ?? []).map(walk).join('')
    return o.type === 'paragraph' || o.type === 'heading' || o.type === 'listitem' ? `${inner}\n` : inner
  }
  return walk(value).replace(/\n+/g, ' ').trim()
}

/** A Question node, or null when either half is missing: Google refuses those. */
export const question = (q: unknown, a: unknown) => {
  const n = node({ name: plainText(q), '@type': 'Question', acceptedAnswer: node({ '@type': 'Answer', text: plainText(a) }) })
  return n && n.name && n.acceptedAnswer ? n : null
}
