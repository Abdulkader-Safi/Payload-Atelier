import type { Field, GlobalConfig } from 'payload'

import type { ResolvedOptions } from '../options.js'

import { isAdminUser } from '../collections/pages.js'
import { aiCrawlers } from '../lib/aiCrawlers.js'
import { urlField } from '../lib/safe-url.js'

export const SITE_SLUG = 'atelier-site'

// Ported from Filament's SiteDetails.php. Values are schema.org type names.
export const SITE_TYPES = [
  'Organization',
  'LocalBusiness',
  'ProfessionalService',
  'Store',
  'Restaurant',
  'MedicalBusiness',
  'RealEstateAgent',
  'AutoRepair',
  'HomeAndConstructionBusiness',
  'EducationalOrganization',
] as const

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const HH_MM = /^(?:[01]\d|2[0-3]):[0-5]\d$/
const time = (name: string): Field => ({
  name,
  type: 'text',
  admin: { placeholder: '09:00', width: '50%' },
  required: true,
  validate: (value: unknown) => (typeof value === 'string' && HH_MM.test(value) ? true : 'Use 24-hour time, e.g. 09:00'),
})

// Address, hours and the like only exist for a LocalBusiness subtype (as in Filament).
const isLocal = (data: Record<string, unknown> | undefined) => (data?.type ?? 'Organization') !== 'Organization'

/** The organisation behind the site, for the JSON-LD graph, share images and llms.txt (FR-SCHEMA-01). */
export const siteGlobal = (resolved: ResolvedOptions, hasMedia = true): GlobalConfig => ({
  slug: SITE_SLUG,
  access: { read: () => true, update: resolved.options.access?.site ?? isAdminUser },
  admin: { group: 'Atelier' },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          fields: [
            { name: 'name', type: 'text', localized: true, required: true },
            {
              name: 'description',
              type: 'textarea',
              admin: { description: 'One or two sentences on what the organisation does. Used by search and AI tools.' },
              localized: true,
            },
            { name: 'legalName', type: 'text', admin: { description: 'Only if it differs from the trading name.' }, maxLength: 255 },
            {
              name: 'type',
              type: 'select',
              admin: { description: 'A local business type unlocks the address and hours, and is what puts a client on the map.' },
              defaultValue: 'Organization',
              options: SITE_TYPES.map((value) => ({ label: value.replace(/(?<=[a-z])(?=[A-Z])/g, ' '), value })),
            },
            urlField({ name: 'url', admin: { description: "The site's home address. Empty means the server URL." } }),
            ...((hasMedia
              ? [
            {
              name: 'logo',
              type: 'upload',
              admin: { description: 'Square or wide, at least 112 px tall. Shown as the organisation logo in search results.' },
              relationTo: resolved.mediaCollection as never,
            },
            {
              name: 'defaultShareImage',
              type: 'upload',
              admin: { description: 'Used when a page has no share image of its own.' },
              relationTo: resolved.mediaCollection as never,
            },
                ]
              : []) as Field[]),
            {
              name: 'sameAs',
              type: 'array',
              admin: { description: 'Social profiles and other pages about the organisation.' },
              fields: [urlField({ name: 'url', required: true })],
              label: 'Profiles',
            },
          ],
          label: 'Identity',
        },
        {
          fields: [
            { name: 'telephone', type: 'text' },
            { name: 'email', type: 'email' },
            {
              name: 'contactPoints',
              type: 'array',
              fields: [
                {
                  name: 'type',
                  type: 'select',
                  options: ['customer support', 'sales', 'billing support', 'technical support', 'reservations'],
                  required: true,
                },
                { name: 'telephone', type: 'text' },
                { name: 'email', type: 'email' },
                { name: 'languages', type: 'text', admin: { description: 'Comma separated, e.g. Arabic, English.' } },
              ],
            },
          ],
          label: 'Contact',
        },
        {
          admin: { condition: (data) => isLocal(data) },
          fields: [
            {
              name: 'address',
              type: 'group',
              fields: [
                { name: 'street', type: 'text', localized: true },
                { name: 'locality', type: 'text', localized: true },
                { name: 'region', type: 'text', localized: true },
                { name: 'postalCode', type: 'text' },
                { name: 'country', type: 'text', admin: { description: 'Two letters, e.g. AE, SA, LB.' }, maxLength: 2 },
              ],
            },
            {
              name: 'geo',
              type: 'group',
              fields: [
                { name: 'latitude', type: 'number', admin: { width: '50%' }, max: 90, min: -90 },
                { name: 'longitude', type: 'number', admin: { width: '50%' }, max: 180, min: -180 },
              ],
            },
            { name: 'priceRange', type: 'text', admin: { description: 'Free text, e.g. $$ or 500 to 5000 AED.' } },
            { name: 'areaServed', type: 'text', admin: { description: 'Comma separated, e.g. Dubai, Abu Dhabi.' } },
            {
              name: 'openingHours',
              type: 'array',
              fields: [
                { name: 'days', type: 'select', hasMany: true, options: DAYS, required: true },
                { type: 'row', fields: [time('opens'), time('closes')] },
              ],
            },
            { name: 'timeZone', type: 'text', admin: { description: 'An IANA time zone, e.g. Asia/Dubai.' }, defaultValue: 'UTC' },
          ],
          label: 'Address and hours',
        },
        {
          fields: [
            { name: 'foundingDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
            { name: 'employees', type: 'number', min: 0 },
            { name: 'vatId', type: 'text', label: 'VAT ID' },
            { name: 'taxId', type: 'text', label: 'Tax ID' },
          ],
          label: 'Legal',
        },
        {
          fields: [
            {
              name: 'aiCrawlers',
              type: 'group',
              admin: { description: 'Whether AI companies may read the site to train models or answer questions. Blocking adds rules to robots.txt; well-behaved crawlers follow them.' },
              fields: [
                {
                  name: 'mode',
                  type: 'radio',
                  defaultValue: 'allow',
                  options: [
                    { label: 'Allow all AI crawlers', value: 'allow' },
                    { label: 'Block the ones I choose', value: 'block' },
                  ],
                },
                {
                  name: 'blocked',
                  type: 'select',
                  admin: { condition: (_, sibling) => sibling?.mode === 'block' },
                  hasMany: true,
                  options: aiCrawlers(resolved.options.aiCrawlers).map((c) => ({ label: c.label, value: c.token })),
                },
              ],
              label: 'AI crawlers',
            },
          ],
          label: 'AI search',
        },
      ],
    },
  ],
  label: 'Site details',
})
