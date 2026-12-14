import type { Field } from 'payload'

import { safeUrl } from '../lib/safe-url.js'

export type MediaValue = { alt?: null | string; height?: null | number; url?: null | string; width?: null | number } | null | number | string

/** A populated media document as an image source, or null when it isn't populated or its URL is unsafe. */
export const media = (value: MediaValue | undefined) => {
  if (!value || typeof value !== 'object') {
    return null
  }
  const src = safeUrl(value.url)
  return src ? { alt: value.alt ?? '', height: value.height ?? undefined, src, width: value.width ?? undefined } : null
}

/** An upload pointed at the site's media collection by the registry. */
export const mediaField = (name: string, label?: string): Field => ({ name, type: 'upload', custom: { atelierMedia: true }, label, relationTo: 'media' })

/**
 * Alt text, required once an image is chosen (FR-LIB-07). Only the default locale must have it:
 * other locales fall back to it. Drafts skip validation, so this bites on publish.
 */
export const altField = (name = 'alt', imageField = 'image'): Field => ({
  name,
  type: 'text',
  admin: { description: 'What the image shows, for people who cannot see it.' },
  label: 'Alt text',
  validate: (value: unknown, { req, siblingData }: { req: { locale?: null | string; payload: { config: { localization: { defaultLocale: string } | false } } }; siblingData: Record<string, unknown> }) => {
    const l = req.payload.config.localization
    const defaultLocale = !l || !req.locale || req.locale === l.defaultLocale
    return siblingData[imageField] && defaultLocale && !String(value ?? '').trim() ? 'Describe the image: alt text is required.' : true
  },
})

export const columnsField: Field = {
  name: 'columns',
  type: 'select',
  options: [
    { label: 'Two', value: '2' },
    { label: 'Three', value: '3' },
    { label: 'Four', value: '4' },
  ],
}

export const columnClasses = (columns: null | string | undefined) =>
  columns === '2' ? 'sm:grid-cols-2' : columns === '4' ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-3'

export const H2 = 'text-2xl font-semibold tracking-tight text-balance sm:text-3xl'
