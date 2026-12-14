import type { Field } from 'payload'

import { urlField } from '../lib/safe-url.js'

/** The ten structured data types (FR-SCHEMA-03): stored value, label, schema.org type. */
export const SCHEMA_TYPES = {
  about: ['About page', 'AboutPage'],
  article: ['Article', 'Article'],
  contact: ['Contact page', 'ContactPage'],
  event: ['Event', 'Event'],
  job: ['Job vacancy', 'JobPosting'],
  listing: ['Listing', 'CollectionPage'],
  person: ['Person', 'Person'],
  product: ['Product', 'Product'],
  service: ['Service', 'Service'],
  standard: ['Standard page', 'WebPage'],
} as const

type TypeKey = keyof typeof SCHEMA_TYPES

/**
 * Postgres caps enum names at 63 characters, and the default names in this group run past it.
 * A function, so the versions table (`_atelier_pages_v`) gets its own enum.
 */
const shortEnum =
  (name: string) =>
  ({ tableName = '' }: { tableName?: string }) =>
    // the table name arrives with this group's path appended; cut it back to the table
    `enum_${tableName.replace(/_structured_data.*$/, '')}_sd_${name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)}`

const opts = (o: Record<string, string>) => Object.entries(o).map(([value, label]) => ({ label, value }))

// Ported from Filament Atelier's Schema/PageTypes.php, with the fields 05 lists.
const dataFields: [TypeKey[], Field][] = [
  [['article'], { name: 'author', type: 'text', admin: { description: 'Leave empty to credit the organization.' } }],
  [['article'], { name: 'publishedAt', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' }, description: 'Leave empty to use the first publish date.' } }],
  [['service'], { name: 'serviceType', type: 'text', admin: { description: 'For example "Physiotherapy".' } }],
  [['service'], { name: 'areaServed', type: 'text', admin: { description: 'Places, separated by commas. Empty uses the site setting.' } }],
  [['product'], { name: 'brand', type: 'text' }],
  [['product'], { name: 'sku', type: 'text', label: 'SKU' }],
  [['service', 'product', 'job'], { name: 'price', type: 'number' }],
  [['service', 'product', 'job'], { name: 'currency', type: 'text', admin: { description: 'Three-letter code, for example KWD.' }, maxLength: 3 }],
  [['product'], { name: 'availability', type: 'select', options: opts({ InStock: 'In stock', OutOfStock: 'Out of stock', PreOrder: 'Pre-order' }) }],
  [['product'], { name: 'condition', type: 'select', options: opts({ DamagedCondition: 'Damaged', NewCondition: 'New', RefurbishedCondition: 'Refurbished', UsedCondition: 'Used' }) }],
  [['product'], { name: 'priceValidUntil', type: 'date' }],
  [['event'], { name: 'start', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } }],
  [['event'], { name: 'end', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } }],
  [['event'], { name: 'location', type: 'text', admin: { description: 'Venue name.' } }],
  [['event'], { name: 'locationAddress', type: 'text' }],
  [['event'], { name: 'attendance', type: 'select', defaultValue: 'OfflineEventAttendanceMode', options: opts({ MixedEventAttendanceMode: 'Both', OfflineEventAttendanceMode: 'In person', OnlineEventAttendanceMode: 'Online' }) }],
  [['event'], { name: 'status', type: 'select', defaultValue: 'EventScheduled', options: opts({ EventCancelled: 'Cancelled', EventMovedOnline: 'Moved online', EventPostponed: 'Postponed', EventRescheduled: 'Rescheduled', EventScheduled: 'Scheduled' }) }],
  [['person'], { name: 'name', type: 'text', admin: { description: 'Leave empty to use the page title.' } }],
  [['person'], { name: 'jobTitle', type: 'text' }],
  [['person'], { name: 'sameAs', type: 'text', admin: { description: 'Profile links, separated by commas.' }, label: 'Profiles' }],
  [['job'], { name: 'postedAt', type: 'date', admin: { description: 'Leave empty to use the first publish date.' } }],
  [['job'], { name: 'validThrough', type: 'date' }],
  [['job'], { name: 'employmentType', type: 'select', options: opts({ CONTRACTOR: 'Contractor', FULL_TIME: 'Full time', INTERN: 'Intern', PART_TIME: 'Part time', TEMPORARY: 'Temporary' }) }],
  [['job'], { name: 'salary', type: 'number' }],
  [['job'], { name: 'salaryUnit', type: 'select', defaultValue: 'MONTH', options: opts({ DAY: 'Day', HOUR: 'Hour', MONTH: 'Month', WEEK: 'Week', YEAR: 'Year' }) }],
  [['job'], { name: 'remote', type: 'checkbox', admin: { description: 'Remote roles are filtered out of remote searches without this.' } }],
  [['job'], { name: 'country', type: 'text', admin: { description: 'Two-letter code. Empty uses the site address.' }, maxLength: 2 }],
]

/**
 * The `structuredData` group on page settings (FR-SCHEMA-03, FR-SCHEMA-05). Not named `schema`:
 * on MongoDB that's Mongoose's own document property, and saving fails.
 */
export const schemaGroup = (): Field => ({
  name: 'structuredData',
  type: 'group',
  fields: [
    { name: 'type', type: 'select', defaultValue: 'standard', enumName: shortEnum('type'), label: 'Structured data type', options: Object.entries(SCHEMA_TYPES).map(([value, [label]]) => ({ label, value })) },
    {
      name: 'data',
      type: 'group',
      admin: { condition: (_, sibling) => !['about', 'contact', 'listing', 'standard'].includes(sibling?.type ?? 'standard') },
      fields: dataFields.map(([types, field]) => ({
        ...field,
        ...(field.type === 'select' ? { enumName: shortEnum(field.name) } : {}),
        // only the fields the picked type uses (FR-SCHEMA-03)
        admin: { ...(field as { admin?: object }).admin, condition: (data: { structuredData?: { type?: string } }) => types.includes(data?.structuredData?.type as TypeKey) },
      })) as Field[],
      label: 'Details',
    },
    {
      name: 'faq',
      type: 'array',
      admin: { description: 'Questions typed here win over the same ones from FAQ blocks.', initCollapsed: true },
      fields: [
        { name: 'question', type: 'text', required: true },
        { name: 'answer', type: 'textarea', required: true },
      ],
      label: 'FAQ',
      localized: true,
    },
    {
      name: 'breadcrumbs',
      type: 'group',
      fields: [
        { name: 'mode', type: 'select', defaultValue: 'auto', enumName: shortEnum('crumbs'), options: opts({ auto: 'From the page address', custom: 'Typed below', none: 'None' }) },
        {
          name: 'items',
          type: 'array',
          admin: { condition: (_, sibling) => sibling?.mode === 'custom' },
          fields: [{ name: 'label', type: 'text', required: true }, urlField({ name: 'url', admin: { description: 'Empty means this page.' } })],
          localized: true,
        },
      ],
    },
  ],
  label: 'Structured data',
})
