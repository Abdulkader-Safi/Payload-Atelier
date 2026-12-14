import type { Payload, PayloadRequest } from 'payload'

import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { buildConfig, createLocalReq, getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import { note } from '../../dev/blocks/note.js'
import { devDatabase } from '../../dev/db.js'
import { canPublish } from '../../src/hooks/publish.js'
import { atelier } from '../../src/index.js'
import { rest } from './rest.js'

const collection = 'atelier-pages'

describe('revisions, restore and publish checks (FR-PUB-04, FR-PUB-06, FR-PUB-07)', () => {
  let payload: Payload
  let call: ReturnType<ReturnType<typeof rest>>

  beforeAll(async () => {
    const cfg = buildConfig({
      admin: { user: 'users' },
      collections: [{ slug: 'users', auth: true, fields: [{ name: 'role', type: 'text' }] }],
      // pruning uses findVersions and deleteVersions: run it on MongoDB too, where CI's database is fresh per run
      db: process.env.DATABASE_URL === 'mongodb-memory' ? await devDatabase() : sqliteAdapter({ client: { url: 'file::memory:' } }),
      // a site that runs jobs gets scheduled publishing
      jobs: { tasks: [{ slug: 'noop', handler: () => ({ output: {} }) }] },
      plugins: [atelier({ access: { publish: ({ req }) => (req.user as { role?: string } | null)?.role === 'admin' }, blocks: [note], revisions: { keep: 2 } })],
      secret: 'test',
      typescript: { autoGenerate: false },
    })
    call = rest(cfg)
    payload = await getPayload({ config: cfg })
  })

  afterAll(async () => {
    await payload.destroy()
  })

  const versions = async (id: number | string) =>
    (await payload.findVersions({ collection, depth: 0, limit: 100, sort: 'updatedAt', where: { parent: { equals: id } } })).docs.map(
      (v) => `${(v.version as { title: string }).title}:${(v.version as { _status: string })._status}`,
    )

  test('keeps the newest published revisions and the drafts after them', async () => {
    const page = await payload.create({ collection, data: { _status: 'published', title: 'v1' } })
    for (const title of ['v2', 'v3']) {
      await payload.update({ id: page.id, collection, data: { title: `${title} draft` }, draft: true })
      await payload.update({ id: page.id, collection, data: { _status: 'published', title } })
    }
    await payload.update({ id: page.id, collection, data: { title: 'v4 draft' }, draft: true })
    const kept = await versions(page.id)
    expect(kept.filter((v) => v.endsWith(':published'))).toEqual(['v2:published', 'v3:published'])
    expect(kept).not.toContain('v1:published')
    expect(kept.at(-1)).toBe('v4 draft:draft')
  })

  test('restoring a revision as a draft leaves the live page alone', async () => {
    const page = await payload.create({ collection, data: { _status: 'published', title: 'Old' } })
    await payload.update({ id: page.id, collection, data: { _status: 'published', title: 'New' } })
    const old = (await payload.findVersions({ collection, where: { and: [{ parent: { equals: page.id } }, { 'version.title': { equals: 'Old' } }] } })).docs[0]
    // the version screen's "Restore as draft"; the Local API drops `draft` on restore, REST keeps it
    await payload.create({ collection: 'users', data: { email: 'admin@example.com', password: 'admin-password-1', role: 'admin' } })
    const { token } = await payload.login({ collection: 'users', data: { email: 'admin@example.com', password: 'admin-password-1' } })
    expect((await call('POST', `${collection}/versions/${old.id}?draft=true`, {}, token)).status).toBe(200)
    expect((await payload.findByID({ id: page.id, collection })).title).toBe('New')
    expect((await payload.findByID({ id: page.id, collection, draft: true })).title).toBe('Old')
  })

  test('offers scheduled publishing only where the site runs jobs', () => {
    const drafts = payload.collections[collection].config.versions.drafts
    expect(drafts && drafts.schedulePublish).toBeTruthy()
  })

  test('a scheduled publish goes live when the job runs, as the person who scheduled it', async () => {
    const make = async (email: string, role: string) => payload.create({ collection: 'users', data: { email, password: 'pass-word-1234', role } })
    const admin = await make('scheduler@example.com', 'admin')
    const editor = await make('lina@example.com', 'editor')
    const schedule = async (title: string, user: { id: number | string }) => {
      const page = await payload.create({ collection, data: { title }, draft: true })
      await payload.jobs.queue({
        input: { type: 'publish', doc: { relationTo: collection, value: String(page.id) }, user: { relationTo: 'users', value: user.id } },
        task: 'schedulePublish',
        waitUntil: new Date(Date.now() - 1000),
      })
      return page.id
    }
    const byAdmin = await schedule('Scheduled', admin)
    const byEditor = await schedule('Not allowed', editor)
    await payload.jobs.run()
    expect((await payload.findByID({ id: byAdmin, collection }))._status).toBe('published')
    // access.publish applies to scheduled publishes too
    expect((await payload.findByID({ id: byEditor, collection }))._status).not.toBe('published')
  })

  test('canPublish follows access.publish for the editor button', async () => {
    const page = await payload.create({ collection, data: { title: 'Check' }, draft: true })
    const req = (role: string) => createLocalReq({ user: { id: 1, collection: 'users', role } as never }, payload)
    const rule = payload.config.custom.atelier.options.access.publish
    expect(await canPublish(rule, await req('admin'), collection, page.id)).toBe(true)
    expect(await canPublish(rule, await req('editor'), collection, page.id)).toBe(false)
  })
})
