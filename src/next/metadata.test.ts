import { afterEach, describe, expect, it, vi } from 'vitest'

import { siteOrigin } from './metadata.js'

const payload = (serverURL = '') => ({ config: { serverURL }, logger: { warn: vi.fn() } }) as never
const forged = new Request('http://evil.example/about', { headers: { 'x-forwarded-host': 'evil.example' } })

describe('siteOrigin', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('uses the configured serverURL, never the request', async () => {
    expect(await siteOrigin(payload('https://site.example/'), forged)).toBe('https://site.example')
  })

  it('ignores a forged host in production and leaves URLs out', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', '')
    expect(await siteOrigin(payload(), forged)).toBe('')
  })

  it('uses the request origin in development only', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', '')
    expect(await siteOrigin(payload(), new Request('http://localhost:3000/x'))).toBe('http://localhost:3000')
  })
})
