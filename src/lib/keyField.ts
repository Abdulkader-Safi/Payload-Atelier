import type { TextField } from 'payload'

export type KeyOption = { label: Record<string, string> | string; value: string }

/**
 * A choice among keys that come from the host's config (layouts, colour tokens).
 * Stored as text, not a select: Payload makes a select a Postgres enum, so
 * removing a layout or token from the config would leave rows the next schema
 * push can't convert. Unknown keys become `fallback` on save, matching the
 * render-time fallback. The options ride along in `custom` for the editor's dropdown (M2).
 */
export const keyField = (
  field: Omit<TextField, 'hasMany' | 'type'>,
  options: KeyOption[],
  fallback: null | string = null,
): TextField =>
  ({
    ...field,
    type: 'text',
    admin: { ...field.admin, description: field.admin?.description ?? `One of: ${options.map((o) => o.value).join(', ')}` },
    custom: { ...field.custom, atelierOptions: options },
    hooks: {
      ...field.hooks,
      beforeChange: [
        ...(field.hooks?.beforeChange ?? []),
        ({ value }) => (typeof value === 'string' && options.some((o) => o.value === value) ? value : fallback),
      ],
    },
  }) as TextField
