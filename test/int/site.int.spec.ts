import type { Payload } from 'payload'

import { getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import config from '../../dev/payload.config.js'

// The Site details global (FR-SCHEMA-01).
describe(`site details (${process.env.DATABASE_URL || 'sqlite'})`, () => {
  let payload: Payload

  beforeAll(async () => {
    payload = await getPayload({ config })
  })

  afterAll(async () => {
    await payload.destroy()
  })

  test('saves the organisation, with name and address per locale', async () => {
    await payload.updateGlobal({
      slug: 'atelier-site',
      data: {
        name: 'Atelier Dental',
        type: 'MedicalBusiness',
        address: { country: 'AE', locality: 'Dubai', street: '1 Beach Road' },
        contactPoints: [{ type: 'reservations', languages: 'Arabic, English', telephone: '+971 4 000 0000' }],
        openingHours: [{ closes: '18:00', days: ['Monday', 'Tuesday'], opens: '09:00' }],
        sameAs: [{ url: 'https://instagram.com/atelier' }],
      },
      locale: 'en',
    })
    await payload.updateGlobal({ slug: 'atelier-site', data: { name: 'أتيليه لطب الأسنان', address: { locality: 'دبي' } }, locale: 'ar' })

    const en = await payload.findGlobal({ slug: 'atelier-site', locale: 'en' })
    const ar = await payload.findGlobal({ slug: 'atelier-site', locale: 'ar' })
    expect(en).toMatchObject({ name: 'Atelier Dental', type: 'MedicalBusiness', address: { country: 'AE', locality: 'Dubai' } })
    expect(ar).toMatchObject({ name: 'أتيليه لطب الأسنان', address: { country: 'AE', locality: 'دبي' } })
    expect(en.openingHours?.[0]).toMatchObject({ closes: '18:00', days: ['Monday', 'Tuesday'], opens: '09:00' })
    expect(en.contactPoints?.[0].type).toBe('reservations')
  })

  test('refuses unsafe profile URLs and bad times', async () => {
    await expect(payload.updateGlobal({ slug: 'atelier-site', data: { sameAs: [{ url: 'javascript:alert(1)' }] } })).rejects.toThrow()
    await expect(
      payload.updateGlobal({ slug: 'atelier-site', data: { openingHours: [{ closes: '25:00', days: ['Monday'], opens: '09:00' }] } }),
    ).rejects.toThrow()
  })

  test('anyone can read it; only admins can change it', async () => {
    expect(await payload.findGlobal({ slug: 'atelier-site', overrideAccess: false })).toHaveProperty('name')
    await expect(payload.updateGlobal({ slug: 'atelier-site', data: { name: 'x' }, overrideAccess: false })).rejects.toThrow()
  })
})
