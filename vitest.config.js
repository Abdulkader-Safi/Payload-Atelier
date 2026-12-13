import fs from 'fs'
import path from 'path'
import { loadEnv } from 'payload/node'
import { fileURLToPath } from 'url'
import tsconfigPaths from 'vite-tsconfig-paths'
import { defineConfig } from 'vitest/config'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default defineConfig(() => {
  loadEnv(path.resolve(dirname, './dev'))

  // own SQLite file, fresh each run, so tests never fight the dev server over dev/payload.db
  if (!process.env.DATABASE_URL) {
    fs.rmSync(path.resolve(dirname, 'dev/test.db'), { force: true })
    process.env.DATABASE_URL = 'file:./dev/test.db'
  }

  return {
    plugins: [
      tsconfigPaths({
        ignoreConfigErrors: true,
      }),
    ],
    test: {
      environment: 'node',
      // one database per run, so files take turns
      fileParallelism: false,
      include: ['dev/**/int.spec.ts', 'src/**/*.test.ts', 'test/**/*.int.spec.ts'],
      hookTimeout: 30_000,
      testTimeout: 30_000,
    },
  }
})
