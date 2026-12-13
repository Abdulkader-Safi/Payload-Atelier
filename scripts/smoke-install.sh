#!/usr/bin/env bash
# FR-INSTALL-01 smoke test, run in CI. Builds the package, creates a fresh blank-template
# Payload project, installs the tarball with only the documented steps, and checks the
# admin Pages entry and a published page. Heavy: a full create-payload-app and next build.
set -euo pipefail

ROOT=$(pwd)
WORK=$(mktemp -d)
PORT=3100

pnpm build
pnpm pack --pack-destination "$WORK"
TARBALL=$(ls "$WORK"/binafold-payload-atelier-*.tgz)

cd "$WORK"
pnpm dlx create-payload-app@3.96.0 --name smoke --template blank --db sqlite \
  --db-connection-string "file:./smoke.db" --secret smoke-secret --use-pnpm --no-git --no-agent --no-deps
cd smoke
# The blank template's engines field allows pnpm 9 to 11 only, so the project itself uses pnpm 10.
P="npx -y pnpm@10"
$P install
$P add "$TARBALL"

# 1. the plugin call
node -e '
const fs = require("fs"); const p = "src/payload.config.ts"; let s = fs.readFileSync(p, "utf8");
s = `import { atelier, defaultBlocks } from "@binafold/payload-atelier"\n` + s;
if (/plugins:\s*\[/.test(s)) s = s.replace(/plugins:\s*\[/, "plugins: [atelier({ blocks: defaultBlocks }), ");
else s = s.replace(/buildConfig\(\{/, "buildConfig({\n  plugins: [atelier({ blocks: defaultBlocks })],");
fs.writeFileSync(p, s)'

# 2. the template's home page clashes with the catch-all
rm "src/app/(frontend)/page.tsx"

# 3. the three route files from the README
F="src/app/(frontend)"
mkdir -p "$F/[[...path]]" "$F/sitemap.xml" "$F/robots.txt"
cat > "$F/[[...path]]/page.tsx" <<'TS'
import config from '@payload-config'
import { atelierPage } from '@binafold/payload-atelier/next'

const { default: Page, generateMetadata } = atelierPage(config)
export default Page
export { generateMetadata }
TS
printf "import config from '@payload-config'\nimport { atelierSitemap } from '@binafold/payload-atelier/next'\n\nexport const GET = atelierSitemap(config)\n" > "$F/sitemap.xml/route.ts"
printf "import config from '@payload-config'\nimport { atelierRobots } from '@binafold/payload-atelier/next'\n\nexport const GET = atelierRobots(config)\n" > "$F/robots.txt/route.ts"

# Production never pushes the schema: SQLite and Postgres need migrations (README step)
$P payload migrate:create initial
$P payload migrate
$P build
PORT=$PORT $P start > server.log 2>&1 &
SERVER=$!
trap 'status=$?; kill $SERVER 2>/dev/null || true; [ $status -ne 0 ] && tail -60 server.log; exit $status' EXIT
B="http://localhost:$PORT"
for _ in $(seq 1 60); do curl -sf "$B/api/users/me" >/dev/null 2>&1 && break; sleep 2; done

REGISTER=$(curl -s -X POST "$B/api/users/first-register" -H 'Content-Type: application/json' \
  -d '{"email":"smoke@example.com","password":"smoke-password"}')
echo "first-register: ${REGISTER:0:200}"
TOKEN=$(echo "$REGISTER" | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')
H="Authorization: JWT $TOKEN"

# the Pages collection is in the admin and the API
curl -sf -o /dev/null "$B/admin/collections/atelier-pages" -H "$H"
curl -sf -X POST "$B/api/atelier-pages" -H "$H" -H 'Content-Type: application/json' \
  -d '{"_status":"published","isHome":true,"title":"Smoke home","sections":[{"blockType":"hero","heading":"Smoke heading"}]}' >/dev/null
curl -sf -X POST "$B/api/atelier-pages" -H "$H" -H 'Content-Type: application/json' \
  -d '{"_status":"published","title":"Smoke page","sections":[{"blockType":"hero","heading":"Inner heading"}]}' >/dev/null

curl -sf "$B/" | grep -q 'Smoke heading'
curl -sf "$B/smoke-page" | grep -q 'Inner heading'
curl -sf "$B/sitemap.xml" | grep -q '<urlset'
echo "smoke install passed ($ROOT)"
