import type { TextField } from 'payload'

// Ported from Filament's Url.php (NFR-03).
const SCHEMES = new Set(['http', 'https', 'mailto', 'sms', 'tel'])

/**
 * The URL when its scheme is allowed, or it has none (`/about`, `#top`,
 * `?q=1`), else null. Browsers drop tabs and newlines inside a URL and
 * ignore leading control characters, so `java\nscript:` is caught too.
 */
export const safeUrl = (input: unknown): null | string => {
  if (typeof input !== 'string') {
    return null
  }
  // eslint-disable-next-line no-control-regex, regexp/no-obscure-range -- C0 controls and space, as browsers strip them
  const url = input.replace(/[\t\n\r]/g, '').replace(/^[\u0000- ]+|[\u0000- ]+$/g, '')
  if (!url) {
    return null
  }
  // A scheme is everything before the first colon, when no / ? or # comes first.
  const match = /^([^/?#]*?):/.exec(url)
  if (!match) {
    return url
  }
  return SCHEMES.has(match[1].toLowerCase()) ? url : null
}

/** A text field for a URL: refused on save unless `safeUrl` accepts it. Render calls `safeUrl` again. */
export const urlField = (field: Omit<TextField, 'hasMany' | 'type'>): TextField =>
  ({
    ...field,
    // lets the Markdown fallback skip addresses (FR-AIO-04)
    type: 'text',
    custom: { ...field.custom, atelierUrl: true },
    validate: (value: unknown) =>
      value == null || value === '' || safeUrl(value) !== null ? true : 'Use a web address (https://...), a path (/about), #anchor, mailto: or tel:',
  }) as TextField
