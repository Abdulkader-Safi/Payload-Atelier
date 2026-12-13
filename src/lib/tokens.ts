import type { SelectField } from 'payload'

import type { Tokens } from '../options.js'

/**
 * Ported from Filament's Tokens.php. Each default points at the matching
 * shadcn variable, so a site built on Payload's website template themes the
 * blocks with no configuration; anywhere else the literal fallback applies.
 */
export const defaultTokens: Tokens = {
  color: {
    border: 'var(--border, #e5e5e5)',
    muted: 'var(--muted-foreground, #737373)',
    'on-primary': 'var(--primary-foreground, #ffffff)',
    primary: 'var(--primary, #171717)',
    surface: 'var(--background, #ffffff)',
    text: 'var(--foreground, #171717)',
  },
  font: {
    arabic: '"Noto Sans Arabic", "Segoe UI", Tahoma, sans-serif',
    sans: 'ui-sans-serif, system-ui, sans-serif',
  },
  space: {
    gutter: '1.5rem',
    section: '6rem',
  },
  width: {
    container: '80rem',
    prose: '48rem',
  },
}

/** Override single tokens without restating the group (FR-TOKEN-01). */
export const mergeTokens = (overrides: Partial<Tokens> = {}): Tokens => {
  const merged: Tokens = {}
  for (const group of new Set([...Object.keys(defaultTokens), ...Object.keys(overrides)])) {
    merged[group] = { ...defaultTokens[group], ...overrides[group] }
  }
  return merged
}

/** `color.primary` gives `var(--atelier-color-primary)`, or undefined for an unknown key. */
export const tokenVar = (tokens: Tokens, key: unknown): string | undefined => {
  if (typeof key !== 'string') {
    return undefined
  }
  const [group, name] = key.split('.')
  return group && name && tokens[group]?.[name] !== undefined ? `var(--atelier-${group}-${name})` : undefined
}

const headline = (name: string) => name.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())

/**
 * A select storing a token key such as `color.primary` (FR-TOKEN-03). The
 * `atelierToken` marker tells the renderer to turn the key into its CSS variable.
 */
export const tokenField = (
  tokens: Tokens,
  group: string,
  field: Omit<SelectField, 'options' | 'type'>,
): SelectField =>
  ({
    ...field,
    type: 'select',
    custom: { ...field.custom, atelierToken: true },
    options: Object.keys(tokens[group] ?? {}).map((name) => ({
      label: headline(name),
      value: `${group}.${name}`,
    })),
  }) as SelectField
