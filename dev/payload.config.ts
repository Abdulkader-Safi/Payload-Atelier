import { atelier, defaultBlocks } from '@binafold/payload-atelier'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { columns } from './blocks/columns.js'
import { faq } from './blocks/faq.js'
import { note } from './blocks/note.js'
import { devDatabase } from './db.js'
import { devUser } from './helpers/credentials.js'
import { testEmailAdapter } from './helpers/testEmailAdapter.js'
import { bare, site } from './layouts/site.js'
import { seed } from './seed.js'
import { SpikePages } from './spike/collection.js'

const dirname = path.dirname(fileURLToPath(import.meta.url))

if (!process.env.ROOT_DIR) {
  process.env.ROOT_DIR = dirname
}

export default buildConfig({
  admin: {
    // dev only: fills the login form with the seeded user (credentials are in dev/helpers/credentials.ts)
    autoLogin: { ...devUser, prefillOnly: true },
    components: {
      views: {
        // M0 spike 1: throwaway full-screen view
        spikeEditor: {
          Component: '/spike/SpikeEditorView.js#SpikeEditorView',
          path: '/spike-editor/:id',
        },
      },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [
    SpikePages,
    {
      slug: 'users',
      admin: { useAsTitle: 'email' },
      auth: true,
      // editors change pages; only admins publish them (FR-PUB-06)
      fields: [{ name: 'role', type: 'select', defaultValue: 'admin', options: ['admin', 'editor'] }],
    },
    {
      slug: 'media',
      fields: [],
      upload: {
        staticDir: path.resolve(dirname, 'media'),
      },
    },
  ],
  db: await devDatabase(),
  editor: lexicalEditor(),
  email: testEmailAdapter,
  localization: {
    defaultLocale: 'en',
    fallback: true,
    locales: [
      { code: 'en', label: 'English' },
      { code: 'ar', label: 'العربية', rtl: true },
    ],
  },
  onInit: async (payload) => {
    await seed(payload)
  },
  plugins: [atelier({ access: { publish: ({ req }) => (req.user as { role?: string } | null)?.role !== 'editor' }, blocks: [...defaultBlocks, note, columns, faq], defaultLayout: 'site',
      layouts: { bare, site },
      menus: { footer: { depth: 0, label: 'Footer' }, main: { label: 'Main menu' } },
      // a host route the plugin doesn't own; listed twice to check the sitemap dedupes (FR-SITE-02)
      sitemap: { sources: [({ locale }) => Promise.resolve(locale === 'en' ? [{ lastModified: '2026-01-02', url: '/blog/hello' }, { url: '/blog/hello' }] : [])] },
    })],
  secret: process.env.PAYLOAD_SECRET || 'test-secret_key',
  sharp,
  typescript: {
    // the dev-time child process never exits and piles up at ~40% CPU each; run pnpm dev:generate-types instead
    autoGenerate: false,
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})
