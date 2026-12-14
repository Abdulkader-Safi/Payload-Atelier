import type { SanitizedConfig } from 'payload'

import { getPayload } from 'payload'

import type { JsonNode } from '../schema/graph.js'

import { buildGraph, siteNodeId } from '../schema/structuredData.js'
import { siteOrigin } from './metadata.js'

type Props = {
  config: Promise<SanitizedConfig> | SanitizedConfig
  locale?: string
  /** The route's own nodes, or a function that gets the site origin and the shared `@id` references. */
  nodes?: ((site: { organization: JsonNode; origin: string; website: JsonNode }) => JsonNode[]) | JsonNode[]
}

/**
 * The site's JSON-LD graph (Organization and WebSite) plus a host route's own nodes, for
 * routes the plugin doesn't own, such as a blog post (FR-SCHEMA-06). A server component.
 */
export const AtelierJsonLd = async ({ config, locale, nodes = [] }: Props) => {
  const payload = await getPayload({ config })
  const origin = await siteOrigin(payload)
  if (!origin) {
    return null
  }
  const ids = { organization: { '@id': siteNodeId(origin, 'organization') }, origin, website: { '@id': siteNodeId(origin, 'website') } }
  const graph = await buildGraph({ locale, nodes: typeof nodes === 'function' ? nodes(ids) : nodes, origin, payload })
  // toJson escapes <, >, & and quotes, so typed text can't close the script element
   
  return <script dangerouslySetInnerHTML={{ __html: graph.toJson() }} type="application/ld+json" />
}
