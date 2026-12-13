import type { DatabaseAdapterResult } from 'payload'

import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { sqliteAdapter } from '@payloadcms/db-sqlite'

/**
 * Pick the adapter from DATABASE_URL so one dev app covers all three:
 *   postgres://...        Postgres
 *   mongodb://...         MongoDB
 *   mongodb-memory        MongoDB in memory (tests)
 *   file:... or unset     SQLite (default: dev/payload.db)
 */
export const devDatabase = async (): Promise<DatabaseAdapterResult> => {
  let url = process.env.DATABASE_URL || 'file:./dev/payload.db'

  if (url === 'mongodb-memory') {
    const { MongoMemoryReplSet } = await import('mongodb-memory-server')
    const memory = await MongoMemoryReplSet.create({ replSet: { count: 3, dbName: 'atelier' } })
    url = `${memory.getUri()}&retryWrites=true`
  }

  if (url.startsWith('postgres')) {
    return postgresAdapter({ pool: { connectionString: url } })
  }

  if (url.startsWith('mongodb')) {
    return mongooseAdapter({ ensureIndexes: true, url })
  }

  return sqliteAdapter({ client: { url } })
}
