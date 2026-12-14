'use client'
import type { ClientField, GroupFieldClientProps, Option } from 'payload'

import { use } from 'react'

import { type Device, DEVICE_LABELS, DEVICES } from '../lib/responsive.js'
import { DeviceContext } from './device.js'
import { RenderFields, useForm, useFormFields } from './payload-ui.js'

const text = (label: unknown) => (typeof label === 'string' ? label : label && typeof label === 'object' ? String(Object.values(label)[0] ?? '') : '')

/**
 * A responsive field in the editor (FR-RESP-03): one input, for the device the preview shows.
 * It shows the inherited value when this device has none, marks a value set here, and Reset
 * removes it. Outside the editor it shows all three devices.
 */
export const ResponsiveField = ({ field, path, schemaPath }: GroupFieldClientProps) => {
  const device = use(DeviceContext)
  const { dispatchFields } = useForm()
  const values = useFormFields(([fields]) => Object.fromEntries(DEVICES.map((d) => [d, fields[`${path}.${d}`]?.value])) as Record<Device, unknown>)
  const children = field.fields as ({ name: string; options?: Option[] } & ClientField)[]
  const label = text(field.label) || ('name' in field ? String(field.name) : '')
  const render = (fields: ClientField[]) => <RenderFields fields={fields} parentIndexPath="" parentPath={path} parentSchemaPath={schemaPath ?? path} permissions={true} />

  if (!device) {
    return (
      <fieldset className="atelier-responsive">
        <legend>{label}</legend>
        {render(children)}
      </fieldset>
    )
  }
  const set = (v: unknown) => v !== undefined && v !== null && v !== ''
  const from: Device | undefined = device === 'mobile' ? (set(values.tablet) ? 'tablet' : 'desktop') : device === 'tablet' ? 'desktop' : undefined
  const child = children.find((f) => f.name === device)!
  const optionLabel = (v: unknown) => {
    const option = child.options?.find((o) => (typeof o === 'string' ? o : o.value) === v)
    return option ? text(typeof option === 'string' ? option : option.label) || String(v) : String(v)
  }
  const inherited = from && set(values[from]) ? `${optionLabel(values[from])} (from ${DEVICE_LABELS[from].toLowerCase()})` : undefined
  const own = device !== 'desktop' && set(values[device])
  const shown = { ...child, admin: { ...child.admin, placeholder: inherited }, label } as ClientField

  return (
    <div className="atelier-responsive" data-device={device} data-overridden={own ? '' : undefined}>
      <div className="atelier-responsive__head">
        <span className="atelier-badge">{DEVICE_LABELS[device]}</span>
        {own ? (
          <>
            <span className="atelier-muted">Set for {DEVICE_LABELS[device].toLowerCase()}</span>
            <button
              className="atelier-link"
              onClick={() => dispatchFields({ type: 'UPDATE', path: `${path}.${device}`, value: null })}
              type="button"
            >
              Reset
            </button>
          </>
        ) : null}
      </div>
      {render([shown])}
    </div>
  )
}
