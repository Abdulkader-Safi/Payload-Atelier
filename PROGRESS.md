# Progress

Build status against `docs/spec/06-build-spec.md`. Cards live in `docs/PayloadAtelierPlugin/`.

## Milestones

| Milestone | Status |
|-----------|--------|
| M0: de-risk | done, all five spikes passed with no fallback |
| M1 | done 2026-12-13, PR #4. FR-LAYOUT-02, FR-TOKEN-02 and FR-BLOCK-06 closed in M2 once the preview existed (`dev/e2e/preview.e2e.spec.ts`) |
| M2 | done 2026-12-14, PR #5 |
| M2b: SEO, structured data and AIO | done 2026-12-14, PR #6. CI green on all three adapters; example site builds and passes its e2e tests. Still open from its exit criteria: Google's Rich Results Test on a service page and an FAQ page, which needs a public URL |
| M2c: responsive style settings | done 2026-12-14, PR #7 (FR-RESP-01 to FR-RESP-04; FR-RESP-05's bundled-block part moves to M5 with the block library) |
| M3: editor complete and publishing | done 2026-12-14, PR #8. Ten-step undo and redo, share link in a fresh context and 404 when tampered, editor can't publish through UI or REST |
| M4: site details and menus | done 2026-12-14, PR #9 (draft). Menu edits show on the public site on save; a slug rename moves the menu link; hostile URLs refused |
| M5: block library | next |
| M4 to M9 | not started |

## Deviations from the spec

- 2026-12-13: the M1 card "Scaffold the plugin from the Payload plugin template" was done first, before the M0 spikes, because the spikes run in `dev/`. Scaffolded with `create-payload-app@3.96.0 -t plugin`.
- 2026-12-13: the template pins `next` 16.4.6, React 19.2.9, Vitest 4.0.18 and Playwright 1.63.0. The spec named Vitest 5.1.2 and Playwright 1.66.0 as current; staying on the template's pins until something needs newer.
- 2026-12-13: pnpm 12 approves build scripts through `allowBuilds` in `pnpm-workspace.yaml`, not the template's `pnpm.onlyBuiltDependencies` in `package.json`.
- 2026-12-13: `eslint.config.js` now applies its `defaultESLintIgnores` list; the template defined it but never used it, so `pnpm lint` crawled `.next/` for minutes. Now 8 s.
- 2026-12-13: Vitest includes only `dev/**/int.spec.ts` and `src/**/*.test.ts`; the template also collected the Playwright spec.
- 2026-12-13: `layout` and the `background` shared control are text fields with a save hook, not selects. On Postgres a select is an enum, and removing a layout from the config made the schema push fail on existing rows, which breaks FR-LAYOUT-03. Recorded in 04 and 05.
- 2026-12-13: FR-INSTALL-01's check now deletes the blank template's `app/(frontend)/page.tsx` (it clashes with `[[...path]]`), and the CSS import applies only to Tailwind 4 sites, since the blank template has no Tailwind. Safi's call; recorded in 03.
- 2026-12-13: Payload's blank template (3.96.0) refuses pnpm 12 through its engines field. The CI smoke project uses pnpm 10; hosts on pnpm 12 hit the same wall before our plugin is involved.

- 2026-12-13: added `examples/website/`, the website template with the packed plugin installed. Not in the signed-off spec; recorded as a dated change in 04 and 05 and regenerated into 06. Production build and the template's 4 Playwright tests pass with `atelier()` in its plugins.
- 2026-12-13: token fields store the key as a string (`color.primary`) in a select marked `custom.atelierToken`, not `{ token: 'color.primary' }` as 04 describes. A Payload select can only hold a string. The renderer resolves marked fields to `var(--atelier-color-primary)`, so FR-TOKEN-03 behaves the same.
- 2026-12-14: the editor gets the block list from its own server view, not from `GET /api/atelier/block-registry`. The endpoint's only job beyond that is filtering by page type, which arrives in M6, so it's built there with FR-TYPE-06. Block icons are Heroicons outline names (as in Filament); the editor draws the 12 the Filament blocks use from an inline map in `src/admin/icons.tsx`, with no icon library added.
- 2026-12-14: the preview response doesn't send `X-Robots-Tag` or `Cache-Control: private, no-store`: a Next page can't set response headers. It sets `robots: noindex, nofollow` in its metadata instead, and `connection()` already keeps it out of any cache.
- 2026-12-14: the toolbar's Preview and View live links arrived in M2 at Safi's request (planned with FR-PUB-05 in M3). Preview opens the draft with the editor's token; the signed share link and its endpoint are still M3.
- 2026-12-14: the dev app now has Tailwind 4 (`dev/postcss.config.mjs`, `dev/app/(frontend)/globals.css`) like a host site, so the preview and the styles check run against real CSS.
- 2026-12-14: the timed preview test runs in its own CI job against a production build (`next build` + `next start`), ten runs at 1 s: 795 to 801 ms per edit on GitHub's runners. The dev-mode CI jobs skip the 1 s assertion, since `next dev` compiles on first use (up to 1.5 s measured there).
- 2026-12-14: FR-SEO-05's URL preview is a help text with the address pattern beside Payload's slug field, not a live preview.
- 2026-12-14: the plugin adds its upload fields (share image, site logo and default image) only when the media collection exists, so a site without one still starts.
- 2026-12-14: absolute URLs (canonical, hreflang, Open Graph, sitemap, robots) come only from `serverURL` or `NEXT_PUBLIC_SERVER_URL` in production. A security review found the request-host fallback open to Host header injection and cache poisoning; the request host is now used in development only, and production without a configured origin leaves those tags out and logs a warning.
- 2026-12-14: FR-BLOCK-08 is proven with a dev-only FAQ block until the M5 block library ships the bundled one. The JSON-LD check is structural; Google's Rich Results Test runs on the example site before release.
- 2026-12-14: breadcrumbs offer a "None" mode beside auto and custom, as in Filament.
- 2026-12-14: the page's structured data group is `structuredData`, not `schema` as 05 first said. On MongoDB `schema` is a Mongoose document property and pages failed to save; the selects in it carry short Postgres enum names. An existing local SQLite database asks about the column rename on the next `pnpm dev`, so answer it in a terminal or start from a fresh database.
- 2026-12-14: SEO tests read head tags as a crawler (Bingbot). Next 16 streams metadata into the body for browsers when `generateMetadata` is slow, and keeps it in `<head>` for crawlers that need it; CI on MongoDB hit the streamed case.
- 2026-12-14: undo and redo, delete and keyboard shortcuts (M3) went in one commit: they share the reducer, the toolbar and the key handler. In a text field Ctrl/Cmd+Z stays the field's own undo; editor undo works everywhere else and from the toolbar.
- 2026-12-14: the Menus screen replaces the menus global's edit view (`/admin/globals/atelier-menus`) instead of a separate `/admin/atelier/menus` route, so Payload's nav link opens it. The global is added only when `options.menus` declares a location. `getMenu` takes the Payload instance or config first, like `atelierPage(config)`, and is exported from the main entry.
- 2026-12-14: the example site never mounted the plugin's public route, so Atelier pages and their preview were a 404 there. Its `[slug]` route now hands over to `atelierPage` when no template page matches (a `[[...path]]` catch-all can't sit beside `[slug]`). The README says how, and the example's admin test checks a published page renders.
- 2026-12-14: the example site's admin import map never listed the plugin's components (generated before the plugin was installed), so its Atelier pages had no Edit page button and no editor. The example checks only covered public pages and the build. Regenerated the map; `pnpm atelier` now regenerates it after each reinstall, and the example's admin test opens the builder from Edit page.
- 2026-12-14: bundled content blocks: the features icon is a short mark (emoji or symbol) instead of a Heroicon name, because no icon set ships to the site; gallery images are translated with their alt text (Filament translated only the heading); the CTA offers padding only. The dev app's stand-in FAQ block is gone: the bundled one replaces it.
- 2026-12-14: menus access, after a security review of M4: the stored menus are readable only by admin-panel users (`isAdminUser`, as for pages) (they hold hidden items and links to unpublished pages), `getMenu` reads with access overridden and filters, and editing defaults to `access.publish` when `access.menus` isn't set, since a menu save is live. Spec 05 updated.
- 2026-12-14: preview timing CI job: run 49254761380 had two outliers (1061 and 1816 ms) out of 30; its rerun measured 809 to 827 ms for all 30. Run 49259051947 had one outlier (1320 ms) of 30 again. Two outliers in three runs looks like a real tail: 1816 ms fits a failed save plus the 1 s retry, 1320 ms one extra 500 ms debounce. The timing test now logs each save's status and duration on a slow edit, to find the cause.
- 2026-12-14: restoring a revision follows Payload's version screen. "Restore as draft" leaves the live page alone; plain "Restore" also publishes and needs publish access. Payload reads the draft flag before hooks run, and its Local API drops it on restore.
- 2026-12-14: revisions are pruned by an afterChange hook (newest `revisions.keep` published versions and everything after them); `maxPerDoc` is unlimited because it counted autosaved drafts.
- 2026-12-14: preview responses have no `X-Robots-Tag` header (a Next page can't set one). They are `private, no-store`, carry a robots noindex meta tag, and robots.txt disallows preview URLs.
- 2026-12-14: scheduled publishing is Payload's own `schedulePublish`, on only when the site runs jobs, and lives in Payload's document view. The job publishes as the person who scheduled it, so an editor can't publish by scheduling. Cancelling a scheduled job is a delete in `payload-jobs`, which the host's `jobs.access` governs: an editor allowed to delete jobs could cancel someone else's scheduled publish. It can delay a publish, never expose content; the README should say so.
- 2026-12-14: Payload's website template seed typed its globals as every `GlobalSlug`, so any plugin global without `navItems` broke `next build`. The example narrows it to `header` and `footer`; the README's install notes should mention it.
- 2026-12-14: responsive fields show a text badge (Desktop, Tablet, Mobile) for the device being edited, not an icon. Hiding per device uses exact width ranges and doesn't cascade the way style values do: hiding on tablet leaves the section visible on phones.
- 2026-12-14: the "Bundled blocks use responsive settings" card waits for M5; today's bundled hero and rich text have no style fields beyond the shared padding and background, which are already responsive.
- 2026-12-14: the sitemap stylesheet is served by the sitemap route at `/sitemap.xml?xsl`, not `/sitemap.xsl`, so the install stays at three route files.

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

From the last keystroke to the repainted preview: median 580 ms, worst 602 ms, over 30 edits in 3 runs (re-measured after the fix below; the first measurement, 625 ms median, already ran on a loaded machine). Target 1 s. 500 ms of it is the autosave debounce, so the draft save, `router.refresh()` and paint take about 80 ms. No fallback needed.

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

Resolved in M3: `revisions.keep` counts published versions only (see the pruning deviation).

In-memory MongoDB failed once to connect at startup ("operation was interrupted") and passed on two reruns. CI should retry that job once.

### Spike 5: blocks per page type (passed, 2026-12-13)

`filterOptions` on a blocks field works in 3.96 and covers both paths, so no picker filter or custom `validate` is needed.

- Save: a `post` holding a block it doesn't allow is rejected with an error naming `sections`, on create and when an existing page switches type. Passes on all three adapters (`dev/spike/int.spec.ts`).
- Picker: in Payload's native edit view, the "add block" drawer offers both blocks for a `page` and only the allowed one once the type changes to `post`, without a reload (`dev/spike/filter.e2e.spec.ts`). The allowed list travels in form state as `blocksFilterOptions` on the blocks field, so the M2 picker can read it from there.

### Stuck type-generation processes (found 2026-12-13)

While re-running spike 2 the latency rose to a 1.3 s median. The cause was outside the editor: Payload's dev-time type generation (`typescript.autoGenerate`, on by default) starts a `payload generate:types` child on every config reload, and these never exited. 30 of them were running at about 40% CPU each, pushing the load average to 55 on 12 cores. The dev config now sets `autoGenerate: false`; run `pnpm dev:generate-types` after a schema change. With them gone, latency dropped to the numbers above.

Checked in `examples/website/` (plain website template, SQLite, default `autoGenerate`): three config reloads left no stuck process. So the cause is something in `dev/`'s setup, not Payload itself, and there's no README warning to write. `dev/` keeps `autoGenerate: false`.

## Measurements

| What | Result | Target | Where |
|------|--------|--------|-------|
| Preview pause-to-painted, 12 sections | median 580 ms, max 602 ms | 1 s | M2 Pro 16 GB, `next dev`, SQLite |
| Editor preview, field fill to new heading visible in the iframe, 9 edits over 3 runs (`dev/e2e/preview.e2e.spec.ts`) | 798 to 809 ms | 1 s | M2 Pro 16 GB, `next dev`, SQLite; includes Playwright's polling |
| Version rows after 100 autosaves | 2 | 1 draft row per document | all three adapters |
| Version rows after 30 publish-and-edit cycles, `maxPerDoc: 20` | 20 (10 published, 10 drafts) | capped at 20 | all three adapters |
