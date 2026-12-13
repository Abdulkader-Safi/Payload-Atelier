import type { Payload } from 'payload'

import { getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import { devUser } from '../../dev/helpers/credentials.js'
import config from '../../dev/payload.config.js'
import { rest } from './rest.js'

const run = Date.now().toString(36)
const collection = 'atelier-pages'

describe(`publishing (${process.env.DATABASE_URL || 'sqlite'})`, () => {
  let payload: Payload
  let token: string
  const post = (path: string, body: unknown, token?: string) => rest(config)('POST', path, body, token)

  beforeAll(async () => {
    payload = await getPayload({ config })
    token = (await payload.login({ collection: 'users', data: devUser })).token!
  })

  afterAll(async () => {
    await payload.destroy()
  })

  test('publish makes the latest draft live, unpublish takes it offline (FR-PUB-02)', async () => {
    const page = await payload.create({ collection, data: { sections: [{ blockType: 'note', heading: 'v1' }], title: `Pub ${run}` }, draft: true, locale: 'en' })
    await payload.update({ id: page.id, collection, data: { sections: [{ blockType: 'note', heading: 'v2' }] }, draft: true, locale: 'en' })

    const visitor = () => payload.find({ collection, overrideAccess: false, where: { id: { equals: page.id } } })
    expect((await visitor()).docs).toHaveLength(0)

    expect((await post('atelier/publish', { pageId: page.id }, token)).status).toBe(200)
    const live = (await visitor()).docs[0]
    expect((live.sections as { heading?: string }[])[0].heading).toBe('v2')
    expect(live.firstPublishedAt).toBeTruthy()
    expect(live.lastPublishedAt).toBe(live.firstPublishedAt)

    // republish keeps the first date and moves the last
    await new Promise((r) => setTimeout(r, 5))
    await post('atelier/publish', { pageId: page.id }, token)
    const again = (await visitor()).docs[0]
    expect(again.firstPublishedAt).toBe(live.firstPublishedAt)
    expect(again.lastPublishedAt).not.toBe(live.lastPublishedAt)

    expect((await post('atelier/unpublish', { pageId: page.id }, token)).status).toBe(200)
    expect((await visitor()).docs).toHaveLength(0)
    expect(await payload.findByID({ id: page.id, collection, draft: true })).toBeTruthy()
  })

  test('the endpoints reject visitors and unknown pages', async () => {
    const page = await payload.create({ collection, data: { title: `Anon ${run}` }, draft: true })
    expect((await post('atelier/publish', { pageId: page.id })).status).toBe(404)
    expect((await post('atelier/publish', { pageId: 999_999 }, token)).status).toBe(404)
    expect((await post('atelier/publish', {}, token)).status).toBe(400)
  })
})
