# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Payload Atelier (`@binafold/payload-atelier`) is a Payload CMS 3 plugin: developer-defined blocks, a full-screen editor with a live preview of the real Next.js page, multi-language with RTL, plus SEO and JSON-LD. It ports Filament Atelier, whose source at `/Users/safi/Documents/Safi/Projects/atelier` is the behavioural reference. Port from it, never import it.

## Start here

`docs/spec/06-build-spec.md` is the build spec. Build milestone by milestone (M0 spikes first) and follow its section 13. Files 01 to 05 hold the reasoning. Track progress and deviations in `PROGRESS.md`, along with every measured number.

## Task workflow

Track every task with the `md-kanban` skill. The board is `docs/PayloadAtelierPlugin/`, with one subfolder per milestone (`m0-spikes/` to `m9-release/`). Each task names the FR or NFR IDs it covers.

For each task:

1. Create its card, or move the existing one to `in-progress`.
2. Do the work and run the tests it touches.
3. Set the card to `done`, noting what was built and any deviation (deviations also go in `PROGRESS.md`).
4. Commit the code and the card together, one commit per task, with the task title as the subject.

Every new branch gets a GitHub PR, written to the writing rules. This repo is public: never put a Claude session link in a commit message or PR body.

## Changing the spec

To change the spec, edit the earliest stage the change belongs to (01 to 05), add a dated `> Changes:` note there, then regenerate 06. Never add something new to 06 by hand.

## Commands

pnpm 12 and Node 26. `dev/` is a Payload + Next app that installs the plugin from `src/` through tsconfig paths.

- `pnpm dev`: dev app at http://localhost:3000/admin (login `dev@payloadcms.com` / `test`)
- `pnpm test:int --run`: Vitest on `dev/**/int.spec.ts` and `src/**/*.test.ts`. One file: `pnpm test:int --run src/lib/safe-url.test.ts`
- `pnpm test:e2e`: Playwright against `pnpm dev`
- `pnpm build`: SWC to `dist/` plus `tsc` types
- `pnpm lint`
- `pnpm dev:generate-importmap`: run after adding or renaming an admin component path
- `pnpm dev:generate-types`: run after a schema change. Payload's generator never exits on its own here, so `scripts/payload-generate.mjs` kills it once the file is written. `pnpm dev:generate-importmap` goes through the same wrapper. Never call `payload generate:*` directly.

`examples/website/` is Payload's website template with the plugin installed from the `pnpm pack` tarball, on port 3001. From that folder: `pnpm atelier` rebuilds and reinstalls the plugin, then `pnpm build` and `pnpm test:e2e` (run `pnpm dev` once first so the schema exists). Run these at the end of every milestone.

`DATABASE_URL` picks the adapter (`dev/db.ts`): unset means SQLite at `dev/payload.db`, `postgres://...` Postgres, `mongodb://...` MongoDB, `mongodb-memory` in-memory MongoDB.

Before writing Next.js code, read the matching guide in `node_modules/next/dist/docs/`; this Next version differs from older training data.

## Rules that are easy to break

- Public routes read only the published document. Drafts live in Payload versions. Only Publish changes what visitors see.
- The preview renders through the same layout and block components as the public page. Never add a second, editor-only renderer.
- The `sections` blocks field is never localized. Translated fields are `localized` inside it, so every locale shares one section order.
- No raw SQL or adapter-specific code. Everything must work on every adapter (Postgres, SQLite, MongoDB).
- Imports of undocumented `@payloadcms/ui` APIs go only in `src/admin/payload-ui.ts`.
- Every client-typed URL goes through `safeUrl`, both on save and at render.
- Public pages ship no plugin JavaScript. The preview script loads only when there's a valid preview token.
