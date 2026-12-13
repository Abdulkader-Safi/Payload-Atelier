import type { Payload } from 'payload'

import config from '@payload-config'
import { getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

let payload: Payload

beforeAll(async () => {
  payload = await getPayload({ config })
})

afterAll(async () => {
  await payload.destroy()
})

describe('dev app', () => {
  test('boots with the plugin and both locales', () => {
    expect(payload.config.localization && payload.config.localization.localeCodes).toEqual(['en', 'ar'])
  })
})
