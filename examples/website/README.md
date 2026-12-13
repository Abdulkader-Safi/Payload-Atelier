# Example: Payload website template with Atelier

Payload's official website template (`create-payload-app@3.96.0 -t website`, SQLite) with `@binafold/payload-atelier` added to its plugins. It installs the plugin from the tarball `pnpm pack` builds, the same file npm ships, so it tests what `dev/` can't: the compiled `dist/`, the package exports and the peer dependencies, inside a real host site.

It runs on port 3001, so it can sit next to the plugin's `pnpm dev` on 3000.

## Run it

From this folder:

```sh
cp .env.example .env      # then set PAYLOAD_SECRET
pnpm atelier              # build and pack the plugin, then install it here
pnpm dev                  # first run pushes the schema to website.db
```

Admin: http://localhost:3001/admin. Run `pnpm atelier` again after every change to the plugin.

## Test it

- `pnpm build`: production build with the plugin installed. Needs one `pnpm dev` run first, because the template's build reads the database.
- `pnpm test:e2e`: the template's Playwright tests, plus Atelier's own as the milestones add them.

## What changed from the template

- `src/plugins/index.ts` adds `atelier()`.
- Port 3001 everywhere the template said 3000.
- `pnpm-workspace.yaml` makes this folder its own workspace and approves build scripts for pnpm 12; `engines.pnpm` allows pnpm 12.
- `pnpm-lock.yaml` isn't committed, because the plugin tarball's hash changes on every build.
