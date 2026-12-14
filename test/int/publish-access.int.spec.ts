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
      // a query rule: only pages whose title contains "ok" may go live
      plugins: [atelier({ access: { publish: () => ({ title: { contains: 'ok' } }) }, blocks: [note] })],
      secret: 'test',
      // the generator Payload spawns on init never exits
      typescript: { autoGenerate: false },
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

  test('a publish sent as a draft is still a publish', async () => {
    const draft = await payload.create({ collection, data: { title: 'Sneaky' }, draft: true })
    expect((await call('PATCH', `${collection}/${draft.id}?draft=true`, { _status: 'published' }, token)).status).toBe(403)
  })

  test('restoring a published version onto a live page needs the rule', async () => {
    const live = await payload.create({ collection, data: { _status: 'published', title: 'Restore me' } })
    await payload.update({ id: live.id, collection, data: { title: 'Restore me later' } })
    const { docs } = await payload.findVersions({ collection, where: { parent: { equals: live.id } } })
    const status = (await call('POST', `${collection}/versions/${docs.at(-1)!.id}`, {}, token)).status
    expect(status).toBe(403)
  })

  test('a bulk publish only touches pages the query rule allows', async () => {
    const yes = await payload.create({ collection, data: { title: 'ok bulk' }, draft: true })
    const no = await payload.create({ collection, data: { title: 'nope bulk' }, draft: true })
    const res = await call('PATCH', `${collection}?where[id][in][0]=${yes.id}&where[id][in][1]=${no.id}`, { _status: 'published' }, token)
    expect(res.status).toBeLessThan(500)
    expect((await payload.findByID({ id: yes.id, collection }))._status).toBe('published')
    expect((await payload.findByID({ id: no.id, collection }))._status).toBe('draft')
  })

  test('a user from another auth collection cannot edit pages', async () => {
    const draft = await payload.create({ collection, data: { title: 'Customer target' }, draft: true })
    await payload.create({ collection: 'customers', data: { email: 'customer@example.com', password: 'customer-password-1' } })
    const { token: customer } = await payload.login({ collection: 'customers', data: { email: 'customer@example.com', password: 'customer-password-1' } })
    expect((await call('PATCH', `${collection}/${draft.id}?draft=true`, { title: 'Mine now' }, customer)).status).toBe(403)
  })
})
