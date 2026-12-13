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

No code yet. The spec defines these scripts (plugin-template layout, pnpm):

- `pnpm test`: unit tests (Vitest)
- `pnpm test:int`: integration on every database adapter (Postgres needs Docker)
- `pnpm test:e2e`: Playwright against `dev/`
- `pnpm test:a11y`: axe checks

Update this section once `package.json` exists.

## Rules that are easy to break

- Public routes read only the published document. Drafts live in Payload versions. Only Publish changes what visitors see.
- The preview renders through the same layout and block components as the public page. Never add a second, editor-only renderer.
- The `sections` blocks field is never localized. Translated fields are `localized` inside it, so every locale shares one section order.
- No raw SQL or adapter-specific code. Everything must work on every adapter (Postgres, SQLite, MongoDB).
- Imports of undocumented `@payloadcms/ui` APIs go only in `src/admin/payload-ui.ts`.
- Every client-typed URL goes through `safeUrl`, both on save and at render.
- Public pages ship no plugin JavaScript. The preview script loads only when there's a valid preview token.
