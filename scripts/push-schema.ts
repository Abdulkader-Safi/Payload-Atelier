import { getPayload } from 'payload'

// Pushes the dev app's schema to DATABASE_URL, for a production build (`next start`), which
// never pushes on its own. Run with `pnpm dev:push-schema`.
import config from '../dev/payload.config.js'

await getPayload({ config })
process.exit(0)
