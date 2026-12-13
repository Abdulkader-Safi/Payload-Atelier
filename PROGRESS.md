# Progress

Build status against `docs/spec/06-build-spec.md`. Cards live in `docs/PayloadAtelierPlugin/`.

## Milestones

| Milestone | Status |
|-----------|--------|
| M0: de-risk | in progress |
| M1 to M9 | not started |

## Deviations from the spec

- 2026-12-13: the M1 card "Scaffold the plugin from the Payload plugin template" was done first, before the M0 spikes, because the spikes run in `dev/`. Scaffolded with `create-payload-app@3.96.0 -t plugin`.
- 2026-12-13: the template pins `next` 16.4.6, React 19.2.9, Vitest 4.0.18 and Playwright 1.63.0. The spec named Vitest 5.1.2 and Playwright 1.66.0 as current; staying on the template's pins until something needs newer.
- 2026-12-13: pnpm 12 approves build scripts through `allowBuilds` in `pnpm-workspace.yaml`, not the template's `pnpm.onlyBuiltDependencies` in `package.json`.
- 2026-12-13: `eslint.config.js` now applies its `defaultESLintIgnores` list; the template defined it but never used it, so `pnpm lint` crawled `.next/` for minutes. Now 8 s.
- 2026-12-13: Vitest includes only `dev/**/int.spec.ts` and `src/**/*.test.ts`; the template also collected the Playwright spec.

## M0 spike results

### Spike 1: editor form in a custom view (passed, 2026-12-13)

A full-screen admin view at `/admin/spike-editor/:id` renders block row 0 of a `spike-pages` doc with `Form` and `RenderFields` from `@payloadcms/ui`, and saves drafts through `PATCH /api/spike-pages/:id?draft=true&autosave=true&locale=xx`. Text, a localized array, an upload and Lexical rich text all edit and save in `en` and `ar`. Proof: `dev/spike/e2e.spec.ts`, 3 of 3 serial runs green. No fallback needed, so the editor design stands.

What it took, for M2:

- The server half calls `buildFormState` (from `@payloadcms/ui/utilities/buildFormState`) with the draft doc as `data`, `renderAllFields: true` and `schemaPath` set to the collection slug. It doesn't fetch the doc itself.
- `Form` needs an `onChange` that calls `useServerFunctions().getFormState`, the same round trip Payload's edit view makes. Without it, "Add item" adds a row to local state and nothing renders.
- `docPermissions` must be passed to both calls. With `undefined`, server-rendered fields (Lexical) come back read-only.
- `RenderFields` takes `parentPath: 'sections.0'` and `parentSchemaPath: 'spike-pages.sections.spike'`; field ids come out as `field-sections__0__heading`.
- Load the draft with `fallbackLocale: false`, or the Arabic form opens holding the English values and saving copies them into Arabic.
- Undocumented imports used: `Form`, `FormSubmit`, `RenderFields`, `useConfig`, `useServerFunctions`, and `buildFormState`. These go in `src/admin/payload-ui.ts` in M2.

### Spike 2: preview latency (passed, 2026-12-13)

From the last keystroke to the repainted preview: median 625 ms, worst 663 ms, over 30 edits in 3 runs. Target 1 s. 500 ms of it is the autosave debounce, so the draft save, `router.refresh()` and paint take about 125 ms. No fallback needed.

Setup: a 12-section page, the spike editor at `/admin/spike-editor/:id` with the preview route `/spike-preview/:id` in an iframe, `next dev`, SQLite. The editor saves with `PATCH ?draft=true&autosave=true`, then posts `atelier:refresh`; the preview calls `router.refresh()` and posts `atelier:painted` two animation frames after the new render commits. Proof: `dev/spike/latency.e2e.spec.ts`.

Scroll position held at 2400 px through every refresh, and a marker set on the iframe's `window` survived, so the iframe never reloaded. No reload means stylesheets aren't refetched, so no flash of unstyled content.

Hardware: measured on an M2 Pro with 16 GB, not the 2021 M1 the spec names. The 125 ms of real work has room to double on slower hardware and still stay under 1 s.

For M2: the bridge needs a same-origin iframe with `allow-scripts` and `allow-same-origin` (ESLint warns about that pair); the preview token from FR-EDIT replaces the spike's unauthenticated draft read.

### Spike 3: adapters (passed, 2026-12-13)

`dev/spike/int.spec.ts` passes on SQLite, Postgres 17 and in-memory MongoDB. No fallback needed: Payload's own `unique: true` on a localized field is enough.

- A localized `slug` with `unique: true` is unique per locale. The same slug in the same locale is rejected (on create and on update) with an error naming `slug`. The same slug in another locale is allowed, on another document or the same one. Many documents with no Arabic slug don't collide on the empty value.
- Localized fields inside a non-localized blocks field save per locale. Arabic writes keep the English rows' ids and order, English stays untouched, an untranslated Arabic field falls back to English, and with `fallbackLocale: false` it reads empty. Reordering in one locale reorders every locale.

Test setup change: Vitest now uses its own `dev/test.db`, recreated each run, and runs test files one at a time. Sharing `dev/payload.db` with a running `pnpm dev` failed with "index already exists" and "database is locked". Postgres for the spike ran in a throwaway container (`atelier-spike-pg`, port 54399).

### Spike 4: autosave versions and maxPerDoc (passed, 2026-12-13)

Same numbers on SQLite, Postgres 17 and in-memory MongoDB (`dev/spike/int.spec.ts`). No pruning hook needed.

- 100 autosaves leave 2 version rows: the row from create, plus one autosave row that later autosaves update in place.
- Publishing adds a row. The first autosave after it adds one more, and the rest update that row.
- `maxPerDoc: 20` caps all versions together, drafts and published alike. After 30 publish-then-edit cycles the document holds exactly 20 rows: 10 published and 10 drafts. Payload deletes the oldest.
- The live doc stays the last publish and the draft stays the last autosave throughout.

Open point for M3 (revisions): with `revisions.keep: 20` passed straight to `maxPerDoc`, a page edited between every publish keeps only its last 10 publishes. Either document "keep counts drafts too" or set `maxPerDoc` to `keep * 2`. Not changed here; it belongs in stage 03 or 05 if Safi wants it.

In-memory MongoDB failed once to connect at startup ("operation was interrupted") and passed on two reruns. CI should retry that job once.

## Measurements

| What | Result | Target | Where |
|------|--------|--------|-------|
| Preview pause-to-painted, 12 sections | median 625 ms, max 663 ms | 1 s | M2 Pro 16 GB, `next dev`, SQLite |
| Version rows after 100 autosaves | 2 | 1 draft row per document | all three adapters |
| Version rows after 30 publish-and-edit cycles, `maxPerDoc: 20` | 20 (10 published, 10 drafts) | capped at 20 | all three adapters |
