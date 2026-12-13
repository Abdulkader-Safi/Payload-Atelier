import type { SanitizedConfig } from 'payload'

import { REST_POST } from '@payloadcms/next/routes'

/**
 * Call Payload's REST layer the way Next would, with no server. Payload exports
 * one handler under every method name, so the method goes on the Request.
 * The handler uses the instance cached under the `default` key.
 */
export const rest =
  (config: Promise<SanitizedConfig>) =>
  (method: 'PATCH' | 'POST', path: string, body: unknown, token?: string) =>
    REST_POST(config)(
      new Request(`http://localhost/api/${path}`, {
        body: JSON.stringify(body),
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `JWT ${token}` } : {}) },
        method,
      }),
      { params: Promise.resolve({ slug: path.split('?')[0].split('/') }) },
    )
