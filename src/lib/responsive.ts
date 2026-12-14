import type { Field, GroupField } from 'payload'

/** Devices from widest to narrowest; each value cascades to the narrower ones (FR-RESP-01). */
export const DEVICES = ['desktop', 'tablet', 'mobile'] as const
export type Device = (typeof DEVICES)[number]
export type Responsive<T = unknown> = Partial<Record<Device, null | T>>

const LABELS: Record<Device, string> = { desktop: 'Desktop', mobile: 'Mobile', tablet: 'Tablet' }
/** The device a viewport width falls in, by the breakpoints (FR-RESP-02). */
export const deviceFor = (width: number, breakpoints: { mobile: number; tablet: number }): Device =>
  width > breakpoints.tablet ? 'desktop' : width > breakpoints.mobile ? 'tablet' : 'mobile'

export const DEVICE_LABELS = LABELS

export const DEVICE_OPTIONS = DEVICES.map((value) => ({ label: LABELS[value], value }))

/**
 * Turns a field into a responsive one, stored as `{ desktop, tablet, mobile }` with the
 * field's own options in each (FR-RESP-01, FR-RESP-05). On a block's own top-level field it
 * also becomes the `--atelier-{name}` custom property on the section, per device.
 */
export const responsiveField = (field: { name: string } & Field): GroupField =>
  ({
    name: field.name,
    type: 'group',
    // the editor shows one device at a time, following the width switcher (FR-RESP-03)
    admin: { components: { Field: '@binafold/payload-atelier/client#ResponsiveField' } },
    custom: { atelierResponsive: true },
    fields: DEVICES.map((device) => ({
      ...field,
      name: device,
      // only the desktop value starts set; the others inherit until someone sets them
      ...(device === 'desktop' ? {} : { defaultValue: undefined, required: false }),
      label: LABELS[device],
    })),
    label: 'label' in field ? field.label : undefined,
  }) as GroupField

/** A stored value as per-device values; a plain value (saved before it was responsive) is the desktop value. */
export const deviceValues = <T>(value: unknown): Responsive<T> =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Responsive<T>) : value == null ? {} : { desktop: value as T }

export type Declarations = Partial<Record<Device, Record<string, string>>>

/**
 * One section's CSS: desktop declarations, then a media query per smaller device, scoped to
 * the section by its `data-atelier-block` id (FR-RESP-02), then the devices it's hidden on.
 * Empty when there's nothing to set.
 */
export const sectionCss = (
  id: string,
  declarations: Declarations,
  breakpoints: { mobile: number; tablet: number },
  /** Devices the section is hidden on (FR-RESP-04); the editor passes a dimming rule instead of `display:none`. */
  hidden: { css?: string; devices?: Device[] } = {},
) => {
  // ids are generated, but this lands in a <style> element: keep only safe characters
  const selector = `[data-atelier-block="${id.replace(/[^\w-]/g, '')}"]`
  const rule = (d: Record<string, string> | undefined) => {
    const body = Object.entries(d ?? {})
      .map(([prop, value]) => `${prop}:${value.replace(/[<>{};]/g, '')}`)
      .join(';')
    return body ? `${selector}{${body}}` : ''
  }
  const tablet = rule(declarations.tablet)
  const mobile = rule(declarations.mobile)
  // hiding doesn't cascade: each device is an exact width range
  const ranges: Record<Device, string> = {
    desktop: `(min-width:${breakpoints.tablet + 1}px)`,
    mobile: `(max-width:${breakpoints.mobile}px)`,
    tablet: `(min-width:${breakpoints.mobile + 1}px) and (max-width:${breakpoints.tablet}px)`,
  }
  const hide = (hidden.devices ?? []).filter((d) => DEVICES.includes(d)).map((d) => `@media ${ranges[d]}{${selector}{${hidden.css ?? 'display:none'}}}`)
  return [rule(declarations.desktop), tablet && `@media (max-width:${breakpoints.tablet}px){${tablet}}`, mobile && `@media (max-width:${breakpoints.mobile}px){${mobile}}`, ...hide]
    .filter(Boolean)
    .join('')
}
