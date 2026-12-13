import type { Payload } from 'payload'

import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { buildConfig, getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import { note } from '../../dev/blocks/note.js'
import { atelier } from '../../src/index.js'
import { rest } from './rest.js'

const collection = 'atelier-pages'

describe('access.publish (its own file: REST uses the default instance)', () => {
  let payload: Payload
  let token: string
  let call: ReturnType<ReturnType<typeof rest>>

  beforeAll(async () => {
    const cfg = buildConfig({
      admin: { user: 'users' },
      collections: [
        { slug: 'users', auth: true, fields: [] },
        { slug: 'customers', auth: true, fields: [] },
      ],
      db: sqliteAdapter({ client: { url: 'file::memory:' } }),
      plugins: [atelier({ access: { publish: () => false }, blocks: [note] })],
      secret: 'test',
    })
    call = rest(cfg)
    payload = await getPayload({ config: cfg })
    await payload.create({ collection: 'users', data: { email: 'editor@example.com', password: 'editor-password-1' } })
    token = (await payload.login({ collection: 'users', data: { email: 'editor@example.com', password: 'editor-password-1' } })).token!
  })

  afterAll(async () => {
    await payload.destroy()
  })

  test('is enforced through REST, not only in the UI (principle 9)', async () => {
    const draft = await payload.create({ collection, data: { title: 'Draft' }, draft: true })
    const live = await payload.create({ collection, data: { _status: 'published', title: 'Live' } })

    // drafts are fine
    expect((await call('PATCH', `${collection}/${draft.id}?draft=true`, { title: 'Draft 2' }, token)).status).toBe(200)
    // publishing, unpublishing and editing a live page directly are not
    expect((await call('POST', 'atelier/publish', { pageId: draft.id }, token)).status).toBe(403)
    expect((await call('PATCH', `${collection}/${draft.id}`, { _status: 'published' }, token)).status).toBe(403)
    expect((await call('POST', 'atelier/unpublish', { pageId: live.id }, token)).status).toBe(403)
    expect((await call('PATCH', `${collection}/${live.id}`, { title: 'Hacked' }, token)).status).toBe(403)
    expect((await payload.findByID({ id: live.id, collection })).title).toBe('Live')
  })

  test('a user from another auth collection cannot edit pages', async () => {
    const draft = await payload.create({ collection, data: { title: 'Customer target' }, draft: true })
    await payload.create({ collection: 'customers', data: { email: 'customer@example.com', password: 'customer-password-1' } })
    const { token: customer } = await payload.login({ collection: 'customers', data: { email: 'customer@example.com', password: 'customer-password-1' } })
    expect((await call('PATCH', `${collection}/${draft.id}?draft=true`, { title: 'Mine now' }, customer)).status).toBe(403)
  })
})
