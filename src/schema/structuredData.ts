// Ported from Filament Atelier's Schema/StructuredData.php and Schema/PageTypes.php.
import type { Payload } from 'payload'

import { SITE_SLUG } from '../globals/site.js'
import { getAtelier } from '../index.js'
import { safeUrl } from '../lib/safe-url.js'
import { resolveTokens } from '../rsc/RenderBlocks.js'
import { localesOf, localizedPath } from '../rsc/resolvePage.js'
import { Graph, type JsonNode, node, nodeId, question } from './graph.js'

/** Structured data types a page can be (FR-SCHEMA-03). The first four refine the WebPage itself. */
export const SCHEMA_TYPES = ['WebPage', 'AboutPage', 'ContactPage', 'CollectionPage', 'Article', 'Service', 'Product', 'Event', 'Person', 'JobPosting'] as const
export type SchemaType = (typeof SCHEMA_TYPES)[number]
const PAGE_SHAPED = new Set<string>(['AboutPage', 'CollectionPage', 'ContactPage', 'WebPage'])

type Media = { url?: null | string } | null | number | string | undefined
type Site = {
  address?: { country?: string; locality?: string; postalCode?: string; region?: string; street?: string }
  areaServed?: string
  contactPoints?: { email?: string; languages?: string; telephone?: string; type?: string }[]
  description?: string
  email?: string
  employees?: number
  foundingDate?: string
  geo?: { latitude?: null | number; longitude?: null | number }
  legalName?: string
  logo?: Media
  name?: string
  openingHours?: { closes?: string; days?: string[]; opens?: string }[]
  priceRange?: string
  sameAs?: { url?: string }[]
  taxId?: string
  telephone?: string
  type?: string
  url?: string
  vatId?: string
}
type PageDoc = { id: number | string } & Record<string, unknown>
type SchemaGroup = {
  breadcrumbs?: { items?: { label?: string; url?: string }[]; mode?: 'auto' | 'custom' | 'none' }
  data?: Record<string, unknown>
  faq?: { answer?: string; question?: string }[]
  type?: string
}

/** Comma-separated text as a list, or undefined. */
const list = (value: unknown) => {
  const items = String(value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  return items.length ? items : undefined
}
const places = (value: unknown) => list(value)?.map((name) => ({ name, '@type': 'Place' }))

/** Builds one page's graph, or the site-only graph for host routes. */
export class StructuredData {
  private site: null | Site = null
  private typed: string[] = []
  readonly graph = new Graph()

  constructor(
    private payload: Payload,
    private origin: string,
    private locale: string | undefined,
  ) {}

  private abs(path: string) {
    return /^[a-z]+:/i.test(path) ? path : `${this.origin}${encodeURI(path)}`
  }

  private media(m: Media) {
    const url = m && typeof m === 'object' ? safeUrl(m.url) : null
    return url ? (/^[a-z]+:/i.test(url) ? url : `${this.origin}${url}`) : undefined
  }

  private schemaType(page: PageDoc): string {
    const t = (page.schema as SchemaGroup | undefined)?.type
    return t && (SCHEMA_TYPES as readonly string[]).includes(t) ? t : 'WebPage'
  }

  private typeFields(type: string, page: PageDoc, url: string, name: unknown): JsonNode {
    const d = ((page.schema as SchemaGroup | undefined)?.data ?? {}) as Record<string, any>
    const org = { '@id': this.siteId('organization') }
    const offer = node({
      '@type': 'Offer',
      availability: d.availability ? `https://schema.org/${d.availability}` : undefined,
      itemCondition: d.condition ? `https://schema.org/${d.condition}` : undefined,
      price: d.price,
      priceCurrency: d.currency,
      priceValidUntil: d.priceValidUntil?.slice?.(0, 10),
      url,
    })
    switch (type) {
      case 'Article':
        return {
          author: d.author ? { name: d.author, '@type': 'Person' } : org,
          dateModified: page.lastPublishedAt,
          datePublished: d.publishedAt ?? page.firstPublishedAt,
          headline: name,
          publisher: org,
        }
      case 'Event':
        return {
          endDate: d.end,
          // a cancelled event with no status keeps advertising itself
          eventAttendanceMode: `https://schema.org/${d.attendance || 'OfflineEventAttendanceMode'}`,
          eventStatus: `https://schema.org/${d.status || 'EventScheduled'}`,
          location: node({ name: d.location, '@type': 'Place', address: d.locationAddress }),
          offers: offer,
          organizer: org,
          startDate: d.start,
        }
      case 'JobPosting':
        return {
          baseSalary: node({ '@type': 'MonetaryAmount', currency: d.currency, value: node({ '@type': 'QuantitativeValue', unitText: d.salaryUnit || 'MONTH', value: d.salary }) }),
          datePosted: d.postedAt?.slice?.(0, 10) ?? (page.firstPublishedAt as string | undefined)?.slice(0, 10),
          employmentType: d.employmentType,
          hiringOrganization: org,
          jobLocation: node({
            '@type': 'Place',
            address: node({ '@type': 'PostalAddress', addressCountry: d.country ?? this.site?.address?.country, addressLocality: d.location ?? this.site?.address?.locality }),
          }),
          // remote roles need this or they're filtered out of remote searches
          jobLocationType: d.remote ? 'TELECOMMUTE' : undefined,
          title: name,
          validThrough: d.validThrough?.slice?.(0, 10),
        }
      case 'Person':
        return { name: d.name || name, jobTitle: d.jobTitle, sameAs: list(d.sameAs), worksFor: org }
      case 'Product':
        return { brand: d.brand ? { name: d.brand, '@type': 'Brand' } : undefined, offers: offer, sku: d.sku }
      case 'Service':
        return { areaServed: places(d.areaServed) ?? places(this.site?.areaServed), offers: offer, provider: org, serviceType: d.serviceType }
      default:
        return {}
    }
  }

  /** BreadcrumbList: typed items, or one crumb per path segment for nested paths. */
  breadcrumbs(page: PageDoc, url: string) {
    const b = (page.schema as SchemaGroup | undefined)?.breadcrumbs
    const mode = b?.mode ?? 'auto'
    if (mode === 'none') {
      return this
    }
    const { defaultLocale } = localesOf(this.payload.config)
    let items: JsonNode[] = []
    if (mode === 'custom') {
      items = (b?.items ?? [])
        .filter((i) => i.label)
        .map((i, n) => ({ name: i.label, '@type': 'ListItem', item: (safeUrl(i.url) && this.abs(safeUrl(i.url)!)) || url, position: n + 1 }))
    } else {
      const path = typeof page.path === 'string' ? page.path : ''
      const segments = path.split('/').filter(Boolean)
      if (segments.length < 2) {
        return this
      }
      items = [{ name: 'Home', '@type': 'ListItem', item: this.abs(localizedPath('/', this.locale, defaultLocale)), position: 1 }]
      segments.forEach((segment, i) => {
        const last = i === segments.length - 1
        const seo = (page.seo ?? {}) as { metaTitle?: string }
        items.push({
          '@type': 'ListItem',
          // the final crumb is this page; the rest are path segments that may not be pages
          name: last ? seo.metaTitle || String(page.title ?? '') : segment.replace(/[-_]+/g, ' ').replace(/^\p{Ll}/u, (c) => c.toUpperCase()),
          item: last ? url : this.abs(localizedPath(`/${segments.slice(0, i + 1).join('/')}`, this.locale, defaultLocale)),
          position: i + 2,
        })
      })
    }
    if (items.length) {
      this.graph.add({ '@id': nodeId(url, 'breadcrumb'), '@type': 'BreadcrumbList', itemListElement: items })
    }
    return this
  }

  /** FAQ entries typed on the page; they win over block-derived ones (FR-SCHEMA-05). */
  faq(page: PageDoc, url: string) {
    const questions = ((page.schema as SchemaGroup | undefined)?.faq ?? []).map((f) => question(f.question, f.answer)).filter(Boolean)
    if (questions.length) {
      const id = nodeId(url, 'faq')
      this.graph.add({ '@id': id, '@type': 'FAQPage', inLanguage: this.locale, mainEntity: questions })
      this.typed.push(id)
    }
    return this
  }

  /** Nodes contributed by visible blocks (FR-BLOCK-08); a shared `@id` merges (FR-SCHEMA-04). */
  fromBlocks(page: PageDoc, url: string) {
    const atelier = getAtelier(this.payload.config)!
    for (const row of (page.sections ?? []) as ({ blockType?: string; hidden?: boolean } & Record<string, unknown>)[]) {
      const block = row.hidden ? undefined : atelier.registry.get(row.blockType ?? '')
      if (!block?.structuredData) {
        continue
      }
      for (const contributed of block.structuredData({ data: resolveTokens(block.fields, row, atelier.tokens), locale: this.locale, url })) {
        // typed wins: merging would list a question twice whenever someone typed what a block says
        if (!this.typed.includes(contributed['@id'] as string)) {
          this.graph.add(contributed)
        }
      }
    }
    return this
  }

  async loadSite() {
    this.site = (await this.payload.findGlobal({ slug: SITE_SLUG as never, depth: 1, locale: this.locale as 'all' }).catch(() => null)) as null | Site
    return this
  }

  /** The page's main entity for non page-shaped types, linked from the WebPage (FR-SCHEMA-03). */
  mainEntity(page: PageDoc, url: string) {
    const type = this.schemaType(page)
    if (PAGE_SHAPED.has(type)) {
      return this
    }
    const seo = (page.seo ?? {}) as { aiSummary?: string; metaDescription?: string; metaTitle?: string; shareImage?: Media }
    const id = nodeId(url, 'mainentity')
    const name = seo.metaTitle || page.title
    this.graph.add({
      name,
      '@id': id,
      '@type': type,
      description: seo.metaDescription || seo.aiSummary,
      image: this.media(seo.shareImage),
      url,
      ...this.typeFields(type, page, url, name),
    })
    if (this.graph.has(id)) {
      this.graph.add({ '@id': nodeId(url, 'webpage'), '@type': 'WebPage', mainEntity: { '@id': id } })
    }
    return this
  }

  /** Organization (or its LocalBusiness subtype) and the logo, from Site details (FR-SCHEMA-01). */
  organization() {
    const s = this.site ?? {}
    const logo = this.media(s.logo)
    const geo = s.geo?.latitude != null && s.geo?.longitude != null ? { '@type': 'GeoCoordinates', latitude: s.geo.latitude, longitude: s.geo.longitude } : undefined
    this.graph.add({
      name: s.name,
      '@id': this.siteId('organization'),
      '@type': s.type || 'Organization',
      address: node({
        '@type': 'PostalAddress',
        addressCountry: s.address?.country,
        addressLocality: s.address?.locality,
        addressRegion: s.address?.region,
        postalCode: s.address?.postalCode,
        streetAddress: s.address?.street,
      }),
      areaServed: places(s.areaServed),
      contactPoint: (s.contactPoints ?? []).map((c) =>
        node({ '@type': 'ContactPoint', areaServed: list(s.areaServed), availableLanguage: list(c.languages), contactType: c.type, email: c.email, telephone: c.telephone }),
      ),
      description: s.description,
      email: s.email,
      foundingDate: s.foundingDate?.slice(0, 10),
      geo,
      image: logo ? { '@id': this.siteId('logo') } : undefined,
      legalName: s.legalName,
      logo: logo ? { '@id': this.siteId('logo') } : undefined,
      numberOfEmployees: s.employees,
      openingHoursSpecification: (s.openingHours ?? [])
        .filter((h) => h.days?.length)
        .map((h) => node({ '@type': 'OpeningHoursSpecification', closes: h.closes, dayOfWeek: h.days, opens: h.opens })),
      priceRange: s.priceRange,
      sameAs: (s.sameAs ?? []).map((x) => safeUrl(x.url)).filter(Boolean),
      taxID: s.taxId,
      telephone: s.telephone,
      url: safeUrl(s.url) || `${this.origin}/`,
      vatID: s.vatId,
    })
    if (logo) {
      this.graph.add({ '@id': this.siteId('logo'), '@type': 'ImageObject', contentUrl: logo, url: logo })
    }
    return this
  }

  siteId(fragment: string) {
    return `${this.origin}/#${fragment}`
  }

  /** WebPage, or the page-shaped type that refines it (an About page is a WebPage). */
  webPage(page: PageDoc, url: string) {
    const seo = (page.seo ?? {}) as { aiSummary?: string; metaDescription?: string; metaTitle?: string; shareImage?: Media }
    const type = this.schemaType(page)
    const image = this.media(seo.shareImage)
    this.graph.add({
      '@id': nodeId(url, 'webpage'),
      '@type': PAGE_SHAPED.has(type) ? type : 'WebPage',
      about: { '@id': this.siteId('organization') },
      dateModified: page.lastPublishedAt,
      datePublished: page.firstPublishedAt,
      // the AI summary is what the page offers, in plain words (FR-AIO-03)
      name: seo.metaTitle || page.title,
      description: seo.aiSummary || seo.metaDescription,
      inLanguage: this.locale,
      isPartOf: { '@id': this.siteId('website') },
      primaryImageOfPage: image ? { '@id': nodeId(url, 'primaryimage') } : undefined,
      url,
    })
    if (image) {
      this.graph.add({ '@id': nodeId(url, 'primaryimage'), '@type': 'ImageObject', contentUrl: image, url: image })
    }
    return this
  }

  website() {
    this.graph.add({
      name: this.site?.name,
      '@id': this.siteId('website'),
      '@type': 'WebSite',
      description: this.site?.description,
      inLanguage: this.locale,
      publisher: { '@id': this.siteId('organization') },
      url: `${this.origin}/`,
    })
    return this
  }
}

/** The full graph for a published page (FR-SCHEMA-02). */
export const pageGraph = async ({ locale, origin, page, payload, url }: { locale: string | undefined; origin: string; page: PageDoc; payload: Payload; url: string }) => {
  const sd = await new StructuredData(payload, origin, locale).loadSite()
  sd.organization().website().webPage(page, url).breadcrumbs(page, url).mainEntity(page, url).faq(page, url).fromBlocks(page, url)
  return sd.graph
}

/**
 * The site's Organization and WebSite plus the host route's own nodes, for routes the
 * plugin doesn't own, such as a blog post (FR-SCHEMA-06). Point nodes at the
 * organization with `{ '@id': siteNodeId(origin, 'organization') }`.
 */
export const buildGraph = async ({ locale, nodes = [], origin, payload }: { locale?: string; nodes?: JsonNode[]; origin: string; payload: Payload }) => {
  const sd = await new StructuredData(payload, origin, locale).loadSite()
  sd.organization().website()
  for (const n of nodes) {
    sd.graph.add(n)
  }
  return sd.graph
}

export const siteNodeId = (origin: string, fragment: 'logo' | 'organization' | 'website') => `${origin.replace(/\/$/, '')}/#${fragment}`
