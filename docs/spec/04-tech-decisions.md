# Tech decisions

Status: signed off 2026-12-13

For each decision: what was chosen, what else was considered, and why, traced to a requirement (Stage 3) or the mission and users (Stages 1 and 2).

> **Constraints going in:** Payload CMS 3 and Next.js only (Stage 1). No new runtime services, no hosted component, $0 running cost (MIT, open source). Solo developer (Safi) under the Binafold name. Filament Atelier 1.2.0 is the behavioural reference (`Projects/atelier`); its PHP doesn't port, but its data model, JSON-LD builder and editor behaviour do. Install must work on a stock `create-payload-app` project (NFR-08).
> **Changes:** 2026-12-14, responsive style settings (FR-RESP in 03): per-device values stored as a group inside the section and rendered as scoped CSS media queries; see "Responsive style settings".
> **Changes:** 2026-12-13, `layout` and the `background` shared control are text fields, not selects. Payload stores a select as a Postgres enum, so removing a layout or colour token from the config left rows the next schema push couldn't convert (found in M1 on the Postgres run). A save hook maps an unknown key to the default (layouts) or to none (tokens), and the options travel in `custom.atelierOptions` for the editor's dropdown. `pageType` (M6) gets the same treatment when a type is removed. `padding` stays a select: its options are fixed in the plugin.
> Changes: 2026-12-14, added the AI search (AIO) decision: llms.txt and Markdown route files, a maintained AI crawler table, AI summary and opt-out in the `seo` group (FR-AIO in 03).
> Changes: 2026-12-14, preview tokens carry the minting user and the preview reads as that user, after a security review found the access-free read also populated related documents without access checks.
> **Changes:** 2026-12-13, route files take the config: `import config from '@payload-config'` then `atelierPage(config)`, `atelierSitemap(config)`, `atelierRobots(config)`. Next doesn't resolve the host's tsconfig paths inside `node_modules` (a probe package importing `@payload-config` failed with "Module not found"), so one-line re-exports can't work. A `next.config` wrapper aliasing the path was the other option; dropped for the reason in assumption 6. Safi said to go ahead with it on 2026-12-13.
> **Changes:** 2026-12-13, added `examples/website/`: Payload's website template (3.96.0, SQLite) with the plugin installed from the `pnpm pack` tarball, on port 3001. `dev/` reads `src/` through tsconfig paths, so only a separate host app tests the compiled `dist/`, the package exports and the peer dependencies, and a production `next build`. It complements the CI install smoke test on a fresh blank-template project (FR-INSTALL-01); it doesn't replace it. Safi asked for an example project to build and test the plugin.

Versions checked on npm on 2026-12-13: `payload` 3.96.0 (published 2026-12-12), `@payloadcms/ui` 3.96.0, `next` 16.5.0 in Payload's website template, `tailwindcss` 4.3.5, `@dnd-kit/core` 6.3.1, `@dnd-kit/sortable` 10.0.0, `vitest` 5.1.2, `@playwright/test` 1.66.0.

## Overall architecture

- **Choice:** One npm package that is a standard Payload plugin (a function taking and returning the Payload config). At build time it adds collections and globals to the config, plus admin views, endpoints and translations. It also exports React Server Components and Next.js route modules the host frontend re-exports. Everything runs inside the host's one Next.js app: admin, API and public pages. Nothing runs anywhere else.
- **Considered:** A separate editor app talking to Payload's REST API (dropped: two deploys, auth across origins, and Stage 2 rules out separate frontends). Wrapping Puck as payload-puck does (dropped: Puck's model is free-form, the opposite of developer-locked blocks, and it brings its own field system instead of Payload's). Extending Payload's native edit view with Live Preview (dropped in Stage 1: the editor is its own full-screen view).
- **Why:** The plugin pattern is the only way to be "installable in any Payload project" (FR-INSTALL-01). Running inside the host's Next.js app means the preview can render through the site's own components and CSS (FR-EDIT-03) with no second deploy.

## Payload integration

- **Choice:** Payload `^3.96.0` as a peer dependency, with `@payloadcms/ui`, `@payloadcms/next`, `next ^16.4.5`, `react` and `react-dom ^19` as peers too. `@payloadcms/richtext-lexical` and `@payloadcms/plugin-form-builder` are optional peers. Node per Payload's own engines field: `^22.23.5 || ^24.22.3 || >=26.13.1`.
- **Considered:** A floor of 3.90 (dropped: wider reach, but nobody uses it yet and every extra minor is CI time). Next 15 support (dropped: `@payloadcms/next` 3.96 still allows 15.x, but the website template is on 16 and supporting both doubles the routing tests).
- **Why:** NFR-05. Widen the floor later only when an older minor passes the full suite.
- **Landmines:** `@payloadcms/ui` exports many components that aren't documented as public API (`Form`, `RenderFields`, form state helpers). They can change in a minor. Mitigation: pin to `^3.96`, run CI weekly against `payload@latest`, and keep every import from `@payloadcms/ui` in one adapter module so a break is fixed in one file.

## Data storage

- **Choice:** Payload collections and globals only, so any adapter works (FR-INSTALL-02).
  - `atelier-pages` collection: every page, typed or untyped (FR-TYPE-02). Default slug `atelier-pages`, overridable. Admin label "Pages".
  - `atelier-redirects` collection: old path plus locale pointing at a page (FR-SITE-04).
  - `atelier-site` global: organisation details for JSON-LD and the default share image (FR-SCHEMA-01).
  - `atelier-menus` global: one tree per declared location (FR-MENU).
- **Considered:** Slug `pages` (dropped: it collides with the `pages` collection in Payload's own website template, which many sites start from). Raw SQL tables for speed (dropped: breaks MongoDB and NFR-05).
- **Why:** Collections bring access control and versions for free. Localization comes with them, as do the admin list and Payload's APIs.
- **Landmines:** Postgres and SQLite need a migration whenever the plugin's schema changes. Every release that changes fields says so in the changelog, the same rule Filament follows for its migrations.

## The section tree and localization

- **Choice:** A page's sections are one Payload `blocks` field, not localized. Each Atelier block definition becomes a Payload block config. Fields the block marks as translated get `localized: true`; the rest are shared (FR-BLOCK-03). A translated array is a localized `array` field. Each row also gets a `hidden` checkbox (FR-EDIT-13). Payload gives every row a stable `id` (FR-EDIT-12, click-to-select).
- **Considered:** A localized blocks field (dropped: each locale would get its own section order, which breaks FR-I18N-02). A single JSON field holding Filament's exact tree (dropped: loses Payload's field validation, upload population, relationship handling and its admin field components, which the editor relies on).
- **Why:** This maps Filament's "one tree, per-locale values" model directly onto native Payload features (FR-I18N-02, FR-I18N-04 with Payload's `fallback: true`).
- **Landmines:** Per-type block restriction (FR-TYPE-06) needs the blocks field to accept a different allowed set per page type. Verify at M0 whether `filterOptions` on the blocks field does this in 3.96; if it doesn't, the editor's picker filters and a `validate` function rejects disallowed blocks on save.

## Slugs and URLs

- **Choice:** Payload's native slug field, localized, so slugs are unique per locale (FR-SEO-05, FR-I18N-03). A stored, computed `path` field per locale (page type prefix plus slug, `/services/x`) is what the router queries, indexed.
- **Considered:** Filament's separate slugs table (dropped: Payload's localized field covers it). Computing the path at request time (dropped: every request would need the page type to find the page).
- **Why:** FR-I18N-03, FR-TYPE-05.
- **Landmines:** Payload's [slug docs](https://payloadcms.com/docs/fields/slug) describe per-locale uniqueness, and the [index docs](https://payloadcms.com/docs/database/indexes) confirm one index per locale path on MongoDB. Nothing found confirms the same on Postgres and SQLite, and a [GitHub issue](https://github.com/payloadcms/payload/issues/14025) reports collection-level locale-path indexes failing. M0 tests uniqueness on all three adapters; the fallback is a `beforeValidate` uniqueness check by query.

## Drafts and revisions

- **Choice:** Payload versions with drafts on `atelier-pages`. The main document holds the published version and the versions table holds drafts, so editing never reaches the live page (FR-PUB-01). This is the same two-state model as Filament Atelier's draft and published columns: Lina edits the undeployed draft, and Publish deploys it. Editor saves use Payload's autosave path, so they update one autosave version instead of piling up rows. Publish is an update with `_status: 'published'`. Revisions (FR-PUB-04) are Payload's versions. Lina compares and restores them in Payload's native versions view, linked from the editor toolbar. Pruning: `maxPerDoc` set from the `revisions.keep` option (default 20).
- **Considered:** Two JSON fields, draft and published, as in Filament (dropped: re-implements Payload versions and loses its diff view). A custom revisions screen (dropped: Stage 3 open question 2 resolved to reuse the native view).
- **Why:** FR-PUB-01 to FR-PUB-04. Payload already has the model.
- **Landmines:** `maxPerDoc` counts every version, not only published ones. M0 confirms that autosave keeps draft rows to one per document; if it doesn't, an `afterChange` hook prunes draft versions so the count means published revisions.

## Admin editor

- **Choice:** A custom admin view registered through `admin.components.views` at `/admin/atelier/:collection/:id`, opened from an "Edit page" button on the page's native edit screen (FR-EDIT-01). It uses Payload's admin theme and CSS variables, so it follows light and dark mode and Arabic RTL with the rest of the admin. Block settings forms render Payload field configs with `@payloadcms/ui`'s `Form` and `RenderFields`, so every Payload field type works (FR-BLOCK-02). Drag and drop uses `@dnd-kit/core` 6.3.1 and `@dnd-kit/sortable` 10.0.0, the same versions `@payloadcms/ui` 3.96 already depends on, so the host installs nothing new.
- **Considered:** Payload's native document view with Live Preview (dropped in Stage 1). A hand-built form system for block settings (dropped: re-implements every Payload field and breaks FR-BLOCK-02). Another drag library such as `@hello-pangea/dnd` (dropped: a second drag library in the admin bundle for no gain).
- **Why:** FR-EDIT-01 to FR-EDIT-20, NFR-06 (dnd-kit has keyboard sensors and screen reader announcements built in).
- **Landmines:** This is the top risk. No official v3 example renders `RenderFields` with its own form state inside a custom full-screen view, and Payload 2 examples use APIs that no longer exist. M0 builds it first.

## Undo and redo

- **Choice:** The editor owns an in-memory history of the page's section tree and field values: an array of immutable snapshots, capped at 100, with a pointer. Every edit (debounced per field at 400 ms so typing a word is one step) pushes a snapshot. Undo or redo restores a snapshot, which then saves like any other edit (FR-EDIT-15).
- **Considered:** Command-pattern history with inverse operations (dropped: one inverse per action type, more code for the same result at this tree size). Using Payload versions as undo (dropped: a round trip per step, and it mixes session undo with published revisions).
- **Why:** FR-EDIT-15, FR-EDIT-14. A 40-section page tree is small, so whole snapshots are fine.

## Live preview loop

- **Choice:** The preview iframe loads the site's own catch-all page with a signed preview token in the query string. The page renders from the draft (`draft: true` in Payload's Local API) through the site's own layout, block components and stylesheet (FR-EDIT-03). The loop: Lina types, the editor saves the draft about 500 ms after the pause, then posts a message to the iframe. A tiny client script in the preview calls Next's `router.refresh()`, which re-renders the server components and swaps the content without a full reload, so scroll position holds and there's no flash (FR-EDIT-04, FR-EDIT-05). The same script reports clicks on elements carrying `data-atelier-block` back to the editor (FR-EDIT-08) and only loads when the token is present, so public pages ship no plugin JS (FR-RENDER-02).
- **Considered:** A separate unsaved preview state posted to a short-lived store (dropped by Safi in favour of the draft model: one write path, and it works on serverless with no extra store). Payload's `useLivePreview` (dropped: it re-renders client components from form data, and Atelier blocks are server components). Fetching preview HTML and swapping the canvas as Filament does (dropped: `router.refresh()` does the same with no HTML parsing).
- **Why:** FR-EDIT-03 to FR-EDIT-05, FR-EDIT-16, NFR-01. The 500 ms save also satisfies FR-EDIT-16's "within about 2 seconds".
- **Landmines:** Latency is save time plus RSC render plus transfer. The budget is 1 s after the pause (NFR-01): 500 ms debounce, then 500 ms for the save and the refresh together. M0 measures it on the reference machine. Fallback if it misses: cut the debounce to 300 ms and skip `afterChange` hooks on autosave writes.

## Public rendering and routing

- **Choice:** React Server Components, rendered per request. The host adds route files that pass its config to modules from `@binafold/payload-atelier/next`: an optional catch-all page (`app/(frontend)/[[...path]]/page.tsx`, exporting the page and `generateMetadata`), a `sitemap.xml` route handler and a `robots.txt` route handler. Because they sit under the host's `app/`, the host's own routes win (FR-INSTALL-03). Locale comes from the first path segment when it matches a configured locale (FR-I18N-03). Lookup order: published page by path and locale, then redirect, then page type index, then `notFound()`.
- **Considered:** Static generation with on-demand revalidation on publish (deferred: per-request matches Filament, keeps "no cache to clear" true for the sitemap, and NFR-02 is measured before adding caching). Next's `sitemap.ts` metadata route (dropped: it can't add the XSL stylesheet line FR-SITE-06 needs). Serving the sitemap from a Payload endpoint plus a rewrite (dropped: needs a `next.config` wrapper, another host edit).
- **Why:** FR-RENDER-01 to FR-RENDER-04, FR-SITE-01, FR-SITE-03.
- **Landmines:** Three route files, because Next can't serve `sitemap.xml` and `robots.txt` from a page component. FR-INSTALL-03 was amended to match.

## Block components and styling

- **Choice:** Bundled blocks are server components styled with Tailwind 4 utilities, following the conventions of Payload's official website template (Tailwind 4, shadcn-style semantic colours, `class-variance-authority` and `tailwind-merge` where a block has variants). The package ships `@binafold/payload-atelier/tailwind.css`, which the host imports once in its `globals.css`. That file carries the `@source` line pointing at the package's compiled blocks, and an `@theme inline` block mapping Atelier token variables to Tailwind colours, so blocks use classes like `bg-atelier-primary`. Developers replace any bundled block's component through options (FR-LIB-02).
- **Considered:** A plain prebuilt stylesheet with prefixed classes (dropped by Safi: blocks should follow Payload's website template conventions). Unstyled blocks (dropped: the first page would look broken).
- **Why:** Safi's choice, and a site started from `create-payload-app`'s website template gets blocks that match the rest of the site.
- **Landmines:** Forgetting the `tailwind.css` import makes bundled blocks render unstyled with no error, the same silent failure Filament's README warns about. Mitigation: in preview mode, the preview script checks for one known Atelier class rule and shows a banner in the editor if it's missing. Sites without Tailwind 4 can't use the bundled blocks' styling; the README says so up front and points them at writing their own blocks.

## Design tokens

- **Choice:** Tokens are CSS custom properties named `--atelier-*`, emitted in a `<style>` tag by an exported `AtelierTokens` component that both the public layout and the preview render (FR-TOKEN-02). Default values point at the shadcn variables with literal fallbacks, for example `--atelier-color-primary: var(--primary, #0f172a)`. On a site built from Payload's website template the blocks pick up the site's theme with no configuration. Elsewhere they get the fallbacks. Options override one key at a time (FR-TOKEN-01). Token references stored in block fields (`{ token: 'color.primary' }`) resolve to `var(--atelier-color-primary)` before the component runs (FR-TOKEN-03). The RTL font stack is a `[dir='rtl']` rule (FR-TOKEN-04).
- **Considered:** Emitting the shadcn variables themselves (dropped: two sources fighting over `--primary` in the cascade). Tokens as a Payload global editable in the admin (dropped: Stage 1, clients don't restyle the site).
- **Why:** FR-TOKEN-01 to FR-TOKEN-04, and the website-template conventions above.

## Page types and layouts

- **Choice:** Both are plain objects passed in plugin options. A page type becomes a `pageType` key on `atelier-pages`, stored as text, plus its custom fields in a group shown only for that type (`admin.condition`), plus its own admin list. Each type gets a sidebar entry through a custom nav link to the pages list filtered by type (FR-TYPE-01, FR-TYPE-02). Layouts are React server components keyed by name; a `layout` text field on the page stores the key, and an unknown key falls back to the default (FR-LAYOUT-03). Config-driven keys are stored as text, not selects (changed 2026-12-13, see Changes).
- **Considered:** One Payload collection per page type (dropped: FR-TYPE-02 wants one collection and one editor, and collections can't be added at runtime without a migration each). Classes as in Filament (dropped: plain typed objects are the TypeScript and Payload convention).
- **Why:** FR-TYPE-01 to FR-TYPE-06, FR-LAYOUT-01 to FR-LAYOUT-03.
- **Landmines:** Payload's nav doesn't support several entries pointing at one collection with different filters out of the box. M1 tries `admin.components.afterNavLinks` with links to `?where[pageType][equals]=service`. If the list view drops the filter on reload, the fallback is one custom list view per type that reuses Payload's list table.

## Menus

- **Choice:** The `atelier-menus` global stores one array per location. Each item has a localized label, a link (relationship to a page, or a URL), new-tab and hidden flags, and a nested `children` array up to the declared depth (FR-MENU-01, FR-MENU-03). Editing happens in a custom Menus view built from the same sortable components as the editor's section list, because Payload's native array UI can't drag an item into or out of another item's children (FR-MENU-02). An exported `getMenu(location, locale)` returns the resolved tree (FR-MENU-04). URLs go through the shared safe-URL check (FR-MENU-05).
- **Considered:** Payload's native global edit view (dropped: no nest or promote by drag). A relational menu-items collection (dropped: the same tree-in-one-record model Filament chose, for the same reason: one read per menu).
- **Why:** FR-MENU-01 to FR-MENU-05.

## SEO and redirects

- **Choice:** Own fields and own code, ported from Filament. Per-locale SEO fields in a group on `atelier-pages` (FR-SEO-01). `generateMetadata` builds title, description, canonical, Open Graph, Twitter and `alternates.languages` for hreflang (FR-SEO-02 to FR-SEO-04). The sitemap route handler builds XML with alternates and an `xml-stylesheet` line pointing at a bundled XSL (FR-SITE-01, FR-SITE-02, FR-SITE-06). Redirects are written by an `afterChange` hook when a published page's slug changes, pointing at the page id, not a slug, so there are no chains (FR-SITE-04, FR-SITE-05).
- **Considered:** `@payloadcms/plugin-seo` (dropped: its meta fields don't cover canonical, noindex, sitemap exclusion or per-locale toggles, and adding them on top means two field sets). `@payloadcms/plugin-redirects` (dropped: it stores from/to URL pairs that don't follow a page through a second rename, isn't locale-aware, and would be another required plugin). `next-sitemap`, which the website template uses (dropped: build-time generation, and FR-SITE-01 wants per request).
- **Why:** FR-SEO, FR-SITE. Fewer required plugins keeps NFR-08.

## Responsive style settings

- **Choice:** A responsive control is stored as a group `{ desktop, tablet, mobile }` inside the section row, each part using the control's own fixed options. Rows are never localized, so this works on every adapter with no extra tables. The renderer writes one `<style>` element per section that has device values: the desktop declarations on `[data-atelier-block="{id}"]`, then `@media (max-width: {tablet}px)` and `@media (max-width: {mobile}px)` blocks. Shared controls map to real properties (`padding-block`, `background-color`, `display: none` for hide on device). A block's own responsive fields map to custom properties (`--atelier-{name}`), which the block's markup reads with `var()`, so block components never write media queries (FR-RESP-01, FR-RESP-02, FR-RESP-05). Breakpoints default to Elementor's (1024 and 767) and live in options; the default preview widths (1280, 820, 390) fall one in each band. The editor's responsive field component reads the width switcher's current device from the editor store (FR-RESP-03).
- **Considered:** Tailwind responsive classes (`md:py-16`, dropped: generated class names must be in the host's Tailwind source scan, and sites without Tailwind get nothing). Container queries (dropped: the preview resizes the iframe viewport, so media queries already match, and container queries need a wrapper element per section). Separate top-level fields per device such as `paddingTablet` (dropped: triples the fields in every block and its GraphQL type). Breakpoints taken from the preview widths (dropped: a 1024 px laptop would get the tablet style with the default 820 width).
- **Why:** media queries in a `<style>` element need no JavaScript (Stage 3 rule on public pages) and render the same in the preview iframe as on the public page. Fixed options keep Stage 1's ban on free styling.
- **Landmines:** the section id must be CSS-safe in the selector (ids are generated hex, so `[data-atelier-block="..."]` with the value quoted is enough). Existing pages store a plain value; the plugin is unreleased, so no migration ships, but the reader treats a plain value as the desktop value.

## AI search (AIO)

- **Choice:** Two more optional route files beside the sitemap and robots: `app/(frontend)/llms.txt/route.ts` re-exporting `atelierLlms(config)`, and `app/(frontend)/md/[[...path]]/route.ts` re-exporting `atelierMarkdown(config)`. Both read only published documents per request, like the sitemap (FR-AIO-01, FR-AIO-04). The AI crawler list is a select on `atelier-site` whose options are a maintained table of user agents in `src/lib/aiCrawlers.ts`; `atelierRobots` appends one group per blocked agent (FR-AIO-02). The AI summary and opt-out live in the localized `seo` group (FR-AIO-03). Markdown comes from an optional `toMarkdown(props)` on each block definition, with a fallback that walks the block's plain and rich text fields.
- **Considered:** Serving Markdown at `/{path}.md` (dropped: needs a host rewrite or proxy file, while a static `md` segment works beside the catch-all with no config; the cost is that `md` can't be a top-level slug). A free-text user-agent list (dropped: Lina can't be expected to know bot names; Karim can extend the table through options).
- **Why:** FR-AIO-01 to FR-AIO-04, and Safi's 2026-12-14 request.

## Structured data

- **Choice:** A port of Filament's `Schema/Graph` and `StructuredData` to TypeScript: build nodes from site details, the page, the breadcrumb path, the page's structured data type and block contributions; merge nodes by `@id`; prune empty values; render one `<script type="application/ld+json">` with `<` escaped. Exported as `AtelierJsonLd` and `buildGraph()` for the host's own routes (FR-SCHEMA-06). Types come from `schema-dts` (dev dependency only, types erased at build).
- **Considered:** Hand-written node types (dropped: `schema-dts` is Google's own typed schema.org vocabulary and costs nothing at runtime).
- **Why:** FR-SCHEMA-01 to FR-SCHEMA-06.

## Contact form

- **Choice:** When the config contains the form-builder plugin's `forms` collection at plugin init, the contact form block is registered with a relationship to `forms` and renders the chosen form, posting to form-builder's `form-submissions` collection. Otherwise the block isn't registered (FR-LIB-04).
- **Considered:** Own submissions collection (dropped in Stage 3).
- **Why:** FR-LIB-04.
- **Landmines:** Plugin order. If `formBuilderPlugin` runs after `atelier` in the `plugins` array, the `forms` collection doesn't exist yet when Atelier checks. Fix: Atelier checks inside an `onInit`-independent final config pass, or the README says to list form-builder first. M3 picks one and tests both orders.

## Media and rich text

- **Choice:** Image fields are `upload` fields pointing at the host's upload collection, slug `media` by default, set by the `mediaCollection` option. Storage adapters work unchanged. The rich text block uses the host's Lexical editor config and renders with `@payloadcms/richtext-lexical/react`'s `RichText` component.
- **Considered:** A plugin-owned media collection (dropped in Stage 3).
- **Why:** FR-LIB-01, FR-LIB-07, NFR-03 (Lexical renders through its own converters, never raw HTML).

## Access control and preview tokens

- **Choice:** Plugin collections and globals use the host's access functions passed through `access` options, defaulting to "logged-in user" for writes and public reads of published pages only. `access.publish` defaults to the `update` rule and is enforced in a `beforeChange` hook that rejects `_status: 'published'` without it (FR-PUB-06). Preview tokens are HMAC-SHA256 over page id, the minting user and expiry, keyed with the Payload secret, using `node:crypto`; the preview reads the page with that user's access. They are verified in constant time and expire after `preview.linkExpiry` (default 24 h) (FR-PUB-05).
- **Considered:** Next's `draftMode()` cookie (dropped for share links: a cookie needs a login hop first, and a share link must work in a private window for a reviewer with no account). It stays an option for the editor's own iframe if the token-in-URL approach has problems with caching.
- **Why:** FR-PUB-05, FR-PUB-06, NFR-03.

## Admin translations

- **Choice:** English and Arabic strings merged into `config.i18n.translations` under an `atelier` namespace, read with Payload's `useTranslation`. Payload's admin already supports Arabic and runs RTL. Missing keys fall back to English through a lookup wrapper (FR-ADMIN-01, FR-ADMIN-02).
- **Why:** Same mechanism every official Payload plugin uses.

## Build and packaging

- **Choice:** Start from [`payloadcms/plugin-template`](https://github.com/payloadcms/plugin-template): pnpm, the plugin source at the repo root in `src/`, a `dev/` Payload and Next app for manual testing and the end-to-end suite, SWC for compiling, `tsc` for declaration files. Package exports: `.` (the plugin and types), `./client` (admin client components), `./rsc` (server components and render helpers), `./next` (route modules), `./blocks` (bundled block definitions), `./tailwind.css`. ESM only.
- **Considered:** A pnpm monorepo with `packages/` and `apps/` (dropped by Safi: more config for one package). tsup or Rollup (dropped: the template's SWC setup is what Payload's own plugins use, and `'use client'` directives survive it).
- **Why:** NFR-08, and it matches how Payload expects plugins to be laid out.

## Testing and CI

- **Choice:** Vitest for unit tests (graph builder, URL safety, token signing, tree operations, undo history) and integration tests through Payload's Local API on each adapter: SQLite file, Postgres in a GitHub Actions service container, MongoDB via `mongodb-memory-server`. Playwright 1.66 for end to end against `dev/` (editor flows, publish, preview link, RTL, keyboard reordering). `@axe-core/playwright` for WCAG checks on the editor and on a page of every bundled block (NFR-06). Lighthouse CI on one published page for NFR-02. `examples/website/` (the website template with the packed plugin installed) runs a production build and the template's Playwright tests plus Atelier's own, so every milestone is checked in a real host the way users install it. GitHub Actions: the full matrix on every PR, plus a weekly run against `payload@latest`.
- **Why:** FR-INSTALL-02, NFR-02, NFR-05, NFR-06.

## Distribution and releases

- **Choice:** Public package `@binafold/payload-atelier` on npm under the Binafold org, published from GitHub Actions on a version tag with `npm publish --provenance --access public`. Hand-written `CHANGELOG.md` with an "Upgrading" note whenever a release changes the schema, as in Filament. Repo `Abdulkader-Safi/payload-atelier`, tagged `payload-plugin`.
- **Considered:** Changesets (dropped: one package, one maintainer, a changelog by hand is less tooling).
- **Why:** Stage 1 distribution and success signals. Provenance shows the package was built from the public repo.

## Layers that don't apply

- **Hosting:** none. The plugin runs in the host's deployment.
- **Background jobs:** none in v1. Scheduled publishing (FR-PUB-07, Could) uses Payload's jobs queue only on sites that already run it.
- **AI and models:** none.
- **Email and notifications:** none. Contact form email comes from form-builder.
- **Payments, search, analytics:** none.

## Reused from existing work

- Filament Atelier (`Projects/atelier`): the JSON-LD graph builder (`src/Schema/*`), the safe-URL rules (`src/Url.php`), the token defaults (`src/Tokens.php`), the sitemap XSL (`resources/sitemap.xsl`), the English and Arabic strings (`resources/lang/*`), the block field shapes and keys (`src/Blocks/*`), and the docs structure. All ported, none imported.
- Payload: versions and drafts, localization, slug field, admin theme, `@payloadcms/ui` form components and dnd-kit, form-builder.
- Payload website template: the Tailwind 4 and shadcn conventions for bundled block styling, and the frontend route layout the README targets.

## Cost

$0 a month at launch and at the NFR-04 scale target. Public npm packages under an org are free. GitHub Actions is free for public repos, and the matrix fits the free minutes. The host site pays for its own hosting, and the plugin adds no services to it.

## Licensing

Project: MIT. Runtime dependencies: `@dnd-kit/core` and `@dnd-kit/sortable` (MIT). Peers: Payload, `@payloadcms/*`, Next.js, React (all MIT). Dev only: Tailwind (MIT), `schema-dts` (Apache 2.0, types only, not shipped), Vitest (MIT), Playwright (Apache 2.0) and axe-core (MPL 2.0), none shipped. Nothing copyleft ships in the package. Verify at build time with a licence check in CI.

## Top technical risks

1. **The editor form in a custom view.** Rendering Payload field configs with `RenderFields` and our own form state, for localized fields inside blocks plus uploads and nested arrays, with no official v3 example. Spike in M0: one page, two blocks (one with an upload and a localized array), edited in the custom view, saving as a draft. If it fails, the fallback is mounting Payload's native document form for the single selected block row in the sidebar, then cutting the rest of the editor around it.
2. **Preview latency.** Save draft plus `router.refresh()` must land within 1 s of the pause (NFR-01). Spike in M0 with a 12-section page on the reference machine. Fallback: shorter debounce, skip hooks on autosave writes.
3. **Adapter differences.** Per-locale slug uniqueness and localized fields inside non-localized blocks on every adapter (Postgres, SQLite, MongoDB). Spike in M0 with one integration test per adapter. Fallback: query-based uniqueness check.
4. **Undocumented `@payloadcms/ui` APIs changing in a minor.** Mitigation: one adapter module, weekly CI against latest, a caret range pinned to `^3.96`.
5. **Silent Tailwind misconfiguration.** Mitigation: the editor banner described under block styling.

---

### Open questions

None.

### Assumptions confirmed

1. **Editor look : RESOLVED.** The editor uses Payload's admin theme, CSS variables and `@payloadcms/ui` components.
2. **Bundled block styling : RESOLVED.** Tailwind 4 following Payload's website template conventions.
3. **Preview model : RESOLVED.** Two states, as in Filament: edits save to the draft (undeployed) and the preview renders it; Publish deploys the draft to live.
4. **Repo : RESOLVED.** Payload's plugin template layout.
5. **Versions : RESOLVED.** Payload `^3.96`, Next `^16.4.5`, Node per Payload's engines.
6. **Route files : RESOLVED.** Three route files (page, sitemap, robots), each importing the host config and passing it in (changed 2026-12-13, see Changes). FR-INSTALL-01 and FR-INSTALL-03 in Stage 3 amended to match. No `next.config` wrapper.
7. **Collection slug : RESOLVED.** `atelier-pages`, overridable through options.
8. **Caching : RESOLVED.** None in v1, per-request rendering as in Filament. Add `revalidatePath` on publish only if NFR-02 fails.
9. **Sites without Tailwind 4 : RESOLVED.** Custom blocks work anywhere; bundled block styling needs Tailwind 4, stated at the top of the README.
