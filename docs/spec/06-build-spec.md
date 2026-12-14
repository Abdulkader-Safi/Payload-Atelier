# Build spec: Payload Atelier

> **This is the hand-off document for Claude Code.** It is self-contained: build from this file alone. It pulls together stages 1 to 5: product, users, requirements, plus the tech decisions and blueprint. Where it says "see Stage N", that is optional background.

Status: signed off 2026-12-13. Sources: 01 to 05 as of that date.

> Changes: regenerated 2026-12-13 for the `examples/website/` change in 04 and 05, again for the route-file change in 03, 04 and 05, for config-driven keys stored as text (04, 05), and for the FR-INSTALL-01 check (03).
> Changes: regenerated 2026-12-14 for SEO, structured data and AIO moving ahead of the remaining milestones as M2b, with FR-AIO-01 to FR-AIO-04 and the two-tab settings screen (03, 04, 05).
> Changes: regenerated 2026-12-14 for the `structuredData` rename in 05 (no 06 text named the group).
> Changes: regenerated 2026-12-14 for responsive style settings as M2c after M2b (FR-RESP-01 to FR-RESP-05 in 03, the decision in 04, field shapes in 05).
> Changes: regenerated 2026-12-14 for the optional block thumbnail (FR-EDIT-09 in 03, `defineBlock` in 05), and for preview tokens bound to the minting user (05).

## 1. What we're building

Payload Atelier (`@binafold/payload-atelier`, MIT, repo `Abdulkader-Safi/payload-atelier`, published by Binafold) is a Payload CMS 3 plugin. It gives a developer code-defined blocks and gives their client a full-screen page editor with a live preview of the real Next.js page. It is the Payload port of Filament Atelier 1.2.0 (local reference copy at `/Users/safi/Documents/Safi/Projects/atelier`), plus three things Filament lacks: undo and redo, inserting a section anywhere, and a revisions screen.

The difference from payload-canvas and payload-puck: the developer locks down what a section contains, and the client fills it in but can't restyle it. The preview is the production render. Multi-language with RTL lives in one page tree. SEO and JSON-LD come out of the box, with the sitemap and redirects. The primary user is the Payload developer ("Karim"), who installs it in under 10 minutes. The secondary user is their client's marketing manager ("Lina"), who edits pages in English and Arabic without calling the developer. It's used on Safi's own projects first and on client sites once proven.

## 2. Stack (decided, see Stage 4)

| Layer | Choice |
|-------|--------|
| Host platform | Payload `^3.96.0` (peer), `@payloadcms/ui` and `@payloadcms/next` `^3.96.0` (peers) |
| Frontend framework | Next.js `^16.4.5`, React `^19` (peers); public pages are React Server Components rendered per request |
| Runtime | Node per Payload's engines: `^22.23.5`, `^24.22.3` or `>=26.13.1` |
| Database | Whatever Payload adapter the host uses (Postgres, SQLite, MongoDB); plugin uses only collections and globals |
| Storage model | `atelier-pages` and `atelier-redirects` collections; `atelier-site` and `atelier-menus` globals |
| Drafts and revisions | Payload versions with drafts, autosave interval 500 ms, `maxPerDoc` from `revisions.keep` (default 20); native versions view for compare and restore |
| Localization | The host's Payload `localization` config; one non-localized `blocks` field with `localized: true` on translated sub-fields; `fallback` to default locale |
| Slugs | Payload's native slug field, localized, unique per locale; computed `path` field for routing |
| Admin editor | Custom admin view; `@payloadcms/ui` `Form` and `RenderFields`; Payload admin theme and CSS variables |
| Drag and drop | `@dnd-kit/core` 6.3.1 and `@dnd-kit/sortable` 10.0.0 (same versions `@payloadcms/ui` 3.96 ships) |
| Live preview | Iframe of the host's own catch-all page with a signed token; save draft, then `postMessage` and `router.refresh()` |
| Undo and redo | In-memory snapshot history in the editor reducer, cap 100, field edits coalesced at 400 ms |
| Bundled block styling | Tailwind 4 with Payload website template conventions (shadcn-style variables, `class-variance-authority`, `tailwind-merge`); shipped `tailwind.css` with `@source` and `@theme inline` |
| Design tokens | `--atelier-*` CSS custom properties, defaults pointing at shadcn variables with literal fallbacks |
| Rich text | Host's `@payloadcms/richtext-lexical` (optional peer), rendered with its `RichText` component |
| Contact form | `@payloadcms/plugin-form-builder` (optional peer); block registered only when its `forms` collection exists |
| Media | Host's upload collection, slug `media` by default |
| SEO and sitemap | Own fields, Next `generateMetadata`, own `sitemap.xml` and `robots.txt` route handlers with an XSL stylesheet |
| Redirects | Own `atelier-redirects` collection, written by a hook, pointing at page ids |
| Structured data | TypeScript port of Filament's graph builder; `schema-dts` for types (dev only) |
| Access and auth | Host's Payload users and access functions; preview tokens HMAC-SHA256 with `PAYLOAD_SECRET` via `node:crypto` |
| Admin translations | English and Arabic merged into `config.i18n.translations` under `atelier` |
| Repo and build | `payloadcms/plugin-template` layout: pnpm, plugin in `src/`, `dev/` Payload app, SWC build, `tsc` for types, ESM only |
| Testing | Vitest (unit and integration on all three adapters), Playwright 1.66 (end to end), `@axe-core/playwright`, Lighthouse CI, plus `examples/website/` (website template with the packed plugin) |
| CI | GitHub Actions: full matrix per PR, weekly run against `payload@latest`, licence check |
| Distribution | npm `@binafold/payload-atelier`, `npm publish --provenance --access public` on tag; hand-written `CHANGELOG.md` |
| Hosting, jobs, AI, email, payments, search, analytics | None. Scheduled publish only uses Payload jobs where the host already runs them |

## 3. Architecture and principles

```
 Host Next.js app (one deploy)
 +---------------------------------------------------------------------+
 |  /admin  (Payload admin, @payloadcms/next)                          |
 |    native list + edit views for atelier-pages, atelier-redirects    |
 |    custom views:  Editor  /admin/atelier/:collection/:id            |
 |                   Menus   /admin/atelier/menus                      |
 |         |  save draft (Payload REST, draft + autosave)              |
 |         |  postMessage('atelier:refresh')                           |
 |         v                                                           |
 |    <iframe src="/{path}?atelier-preview=<token>&locale=xx">         |
 |                                                                     |
 |  /(frontend)/[[...path]]/page.tsx  -> atelier/next with config      |
 |  /(frontend)/sitemap.xml/route.ts  -> atelier/next with config      |
 |  /(frontend)/robots.txt/route.ts   -> atelier/next with config      |
 |         |                                                           |
 |         v                                                           |
 |  resolvePage(path, locale, draft?) -> Layout -> RenderBlocks        |
 |      -> block RSCs (bundled or host) -> HTML                        |
 |                                                                     |
 |  Payload Local API  ->  DB adapter (Postgres | SQLite | MongoDB)    |
 +---------------------------------------------------------------------+
```

The keystone is the block registry built at config time. `atelier(options)` turns each block definition into a Payload block config (fields, `localized` flags, shared controls) and a render entry (component, `supports`, label field, structured-data function). The admin form and stored data read that one registry. So do the preview and the public page.

**Non-negotiable principles:**

1. Two states, never mixed : the published page is the main document, the draft lives in versions. Public routes read published only. Only Publish changes what visitors see.
2. The preview is the production render : same layout, same block components, same CSS, reading the draft. Never add an editor-only renderer.
3. One tree, per-locale values : the `sections` blocks field is never localized. Translated fields are localized inside it. All locales share one section order.
4. Developer owns the design : clients edit fields the block author declared. No colour pickers, free spacing or layout primitives. Raw HTML is opt-in and access-limited.
5. Payload does the work it already does : versions, localization, access, slugs, uploads, form-builder, the versions view. Don't rebuild them.
6. Every adapter, every time : no raw SQL, no adapter-specific code. Integration tests run on every adapter (Postgres, SQLite, MongoDB).
7. Zero plugin JS on public pages : the preview script loads only with a valid preview token.
8. Every client-typed URL goes through `safeUrl` : on save and again at render.
9. Access checked server-side : collection and global access functions, plus a `beforeChange` hook for publishing. The UI hiding a button is not a check.
10. One adapter module for `@payloadcms/ui` internals : every import of undocumented `@payloadcms/ui` APIs lives in `src/admin/payload-ui.ts`.

## 4. Repository structure

```
payload-atelier/
  src/
    index.ts                 atelier() plugin, public types, defineBlock/definePageType/defineLayout
    options.ts               option types and defaults
    registry/                block and page type registry, Payload block config generation
    collections/             atelier-pages, atelier-redirects
    globals/                 atelier-site, atelier-menus
    hooks/                   path computation, redirects, publish access, first/last published, pruning
    endpoints/               preview-link, publish, unpublish, block-registry
    admin/
      payload-ui.ts          the only file importing undocumented @payloadcms/ui APIs
      editor/                Editor view: reducer, history, sidebar, picker, toolbar, preview frame
      menus/                 Menus view
      components/            Edit page button, nav links for page types, banners
    rsc/                     AtelierPage, RenderBlocks, AtelierTokens, AtelierJsonLd, resolvePage, getMenu
    next/                    route modules: atelierPage, atelierSitemap, atelierRobots (take the host config)
    preview/                 preview client script (refresh, click-to-select, styles check)
    blocks/                  14 bundled block definitions and components
    schema/                  JSON-LD graph builder, page type node builders
    lib/                     safeUrl, token signing, locale collapse, token resolution, tree ops
    i18n/                    en.ts, ar.ts
    styles/tailwind.css      @source + @theme inline for bundled blocks
    sitemap.xsl
  dev/                       Payload + Next app for manual testing and e2e, seed.ts, .env.example
  test/
    unit/                    Vitest unit
    int/                     Vitest integration on each adapter
    e2e/                     Playwright, including a11y and install smoke test
  examples/website/          Payload website template with the packed plugin installed (port 3001): production build and e2e in a real host
  docs/spec/                 this spec (01 to 06)
  README.md  CHANGELOG.md  LICENSE  PROGRESS.md
```

## 5. Data model

Full tables are in Stage 5. Conventions: adapter-default IDs treated as `string | number`, Payload timestamps, ISO 8601 UTC, hard delete unless the host enables Payload trash, no tenancy.

- `atelier-pages` : `title` (localized), `pageType` (text key, indexed), `layout` (text key), `slug` (localized, unique per locale), `path` (localized, computed, indexed), `isHome` (one per site), `seo` (localized group: meta title and description, share image, canonical, noindex, sitemap exclusion, AI summary, AI opt-out), `sections` (blocks, not localized; rows carry `id`, `blockType`, `hidden`, shared controls `background` and `padding`, block fields), `typeFields` (one group per page type), `seo` (localized group: `metaTitle`, `metaDescription`, `shareImage`, `canonical`, `noindex`, `excludeFromSitemap`), `schema` (`type` of 10, per-type `data`, localized `faq`, `breadcrumbs`), `_status`, `firstPublishedAt`, `lastPublishedAt`.
- `atelier-redirects` : `fromPath` (normalised, indexed), `locale`, `page` (relationship), unique on `(fromPath, locale)` by hook.
- `atelier-site` : organisation name (localized), legal name, type (Organization or LocalBusiness subtype), url, logo, default share image, `sameAs`, email, telephone, address (localized), geo, opening hours, time zone, contact points, optional legal identifiers, a localized description, and the AI crawler setting (`allow`, or `block` with a list of user agents).
- `atelier-menus` : one array per declared location; items with localized `label`, `linkType` (`page` or `url`), `page`, localized `url`, `newTab`, `hidden`, nested `children` to the location's depth.
- Bundled block fields (camelCase, keys matching Filament): hero, features, logoWall, testimonials, cta, faq, richText, image, gallery, collection, header, footer, contactForm, rawHtml. Field lists in Stage 5.

## 6. API / command surface

- `atelier(options)` : plugin. Options: `enabled`, `blocks`, `pageTypes`, `layouts`, `defaultLayout`, `tokens`, `menus`, `sitemap`, `mediaCollection`, `collectionSlug`, `access` (`read`, `create`, `update`, `delete`, `publish`, `site`, `menus`), `preview` (`widths`, `linkExpiry`), `revisions.keep`, `rawHtml` (`enabled`, `access`), `overrides`.
- `defineBlock`, `definePageType`, `defineLayout` : typed definitions. `defaultBlocks` : the 14 bundled blocks.
- `BlockProps<T>` : `{ data, id, locale, editing, children, shared }`.
- `atelierPage(config)` (page and `generateMetadata`), `atelierSitemap(config)`, `atelierRobots(config)` : route modules from `/next`.
- `atelierLlms(config)` (`/llms.txt`) and `atelierMarkdown(config)` (`/md/[[...path]]`) : optional AIO route modules from `/next`.
- `resolvePage`, `RenderBlocks`, `AtelierTokens`, `AtelierJsonLd`, `buildGraph`, `getMenu`, `safeUrl` : from `/rsc`.
- `POST /api/atelier/preview-link` : signed share link. Auth: `update`.
- `POST /api/atelier/publish`, `POST /api/atelier/unpublish` : publish state. Auth: `access.publish`.
- `GET /api/atelier/block-registry` : picker data per page type. Auth: logged in.
- Draft saves : Payload's `PATCH /api/{collection}/{id}?draft=true&autosave=true`.
- Errors : Payload `APIError` shape `{ errors: [{ message }] }`.

Package exports: `.`, `./client`, `./rsc`, `./next`, `./blocks`, `./tailwind.css`.

Host install, the whole of it:

```ts
// payload.config.ts
plugins: [atelier({ blocks: defaultBlocks })]
```

```ts
// app/(frontend)/[[...path]]/page.tsx
import config from '@payload-config'
import { atelierPage } from '@binafold/payload-atelier/next'
const { default: Page, generateMetadata } = atelierPage(config)
export default Page
export { generateMetadata }
// app/(frontend)/sitemap.xml/route.ts
import config from '@payload-config'
import { atelierSitemap } from '@binafold/payload-atelier/next'
export const GET = atelierSitemap(config)
// app/(frontend)/robots.txt/route.ts: the same with atelierRobots
// optional, for AI search: app/(frontend)/llms.txt/route.ts with atelierLlms,
// and app/(frontend)/md/[[...path]]/route.ts with atelierMarkdown
```

```css
/* app/(frontend)/globals.css */
@import '@binafold/payload-atelier/tailwind.css';
```

## 7. Screens

- Editor (custom view) : toolbar (back, title, status badge, save state, undo, redo, width switcher, locale switcher, preview link, revisions link, shortcuts, Publish); sidebar list mode (sortable rows labelled by `labelField`, hide toggle, row menu with move, duplicate, delete, add above, add below); sidebar settings mode (Payload form for the row, shared controls, back); block picker modal (grouped, searchable over 12); preview iframe at fixed widths. States: empty page, loading, save failed with retry, unknown block row, viewport under 1024 px, Tailwind styles missing.
- Page settings (Payload native edit view) : two tabs, Content (title, slug, layout, home page, page type fields) and SEO & AIO (SEO fields, AI summary and opt-out, structured data); Edit page button, View live link. Sections hidden here.
- Pages and page type lists (Payload native list) : filtered by `pageType` per nav link; create presets type and seeds starter sections.
- Menus (custom view) : location tabs, two-level sortable tree, item drawer, locale switcher, explicit save, unsaved-changes prompt.
- Site details (Payload native global) : tabs Identity, Contact, Address and hours, Legal.
- Revisions (Payload native versions view) : linked from the editor; restore writes to the draft.
- Public page : layout, tokens, JSON-LD, blocks. States: found, 301, type index, 404, preview with valid token, preview with bad token (404).

## 8. Build plan (milestones)

Effort is large: 94 Must requirements. Build order: M0, M1, M2, M2b, M2c, then M3 to M9. Expect months, not weeks. Each milestone ends with passing tests and a commit.

### M0: de-risk (do this first)

Throwaway spikes in `dev/`, not shipped code. Five questions, each answered with a working demo or a measured number written into `PROGRESS.md`.

- Builds: none (spikes only).
- Tasks:
  1. Editor form in a custom view: register a full-screen admin view, render one block row's Payload fields with `Form` and `RenderFields` (a text field, a localized array, an upload, a rich text), switch locale, save as draft. This is the top risk.
  2. Preview latency: 12-section page, edit a field, save draft with `autosave=true`, `postMessage`, `router.refresh()` in the iframe. Measure pause-to-painted on a 2021 M1 MacBook with 16 GB, `next dev`, SQLite.
  3. Adapters: on Postgres, SQLite and MongoDB, confirm a localized slug is unique per locale, and localized fields inside a non-localized blocks field save and read per locale with fallback.
  4. Versions: confirm autosave keeps one draft row per document, and check how `maxPerDoc` counts.
  5. Per-type block restriction: check whether blocks-field `filterOptions` limits allowed blocks per page type in 3.96.
- Exit criteria: spike 1 edits and saves all four field types in two locales; spike 2 measures at most 1 s; spike 3 passes on all three adapters. Fallbacks if not: (1) mount Payload's native document form for the selected row in the sidebar and cut the editor around it; (2) cut the debounce to 300 ms and skip `afterChange` hooks on autosave writes; (3) `beforeValidate` uniqueness check by query; (4) `afterChange` hook pruning draft-only versions; (5) picker filter plus a `validate` function. Stop and report to Safi if fallback 1 is needed: it changes the editor design.

### M1: foundation and public rendering

- Builds: FR-INSTALL-01, FR-INSTALL-02, FR-INSTALL-03, FR-INSTALL-04, FR-INSTALL-05, FR-BLOCK-01, FR-BLOCK-02, FR-BLOCK-03, FR-BLOCK-04, FR-BLOCK-05, FR-BLOCK-06, FR-BLOCK-07, FR-LAYOUT-01, FR-LAYOUT-02, FR-LAYOUT-03, FR-TOKEN-01, FR-TOKEN-02, FR-TOKEN-03, FR-TOKEN-04, FR-I18N-01, FR-I18N-02, FR-I18N-03, FR-I18N-04, FR-I18N-05, FR-PUB-01, FR-PUB-02, FR-PUB-03, FR-RENDER-01, FR-RENDER-02, FR-RENDER-03, FR-RENDER-04
- Tasks: scaffold from `payloadcms/plugin-template` and rename; typed options; registry and Payload block config generation; `atelier-pages` with versions, slug, path hook, `isHome`; `resolvePage`, `AtelierPage`, `RenderBlocks` with per-section error boundary, locale routing, `lang` and `dir`; layouts; tokens and `tailwind.css`; publish and unpublish endpoints with `access.publish` hook; two test blocks (hero, rich text) as the first bundled blocks; `dev/seed.ts`; CI matrix on three adapters.
- Exit criteria: a seeded page publishes and renders at `/` and `/ar` on all three adapters with JS disabled; drafts never leak; unit and integration suites green.

### M2: editor core (end of POC)

- Builds: FR-EDIT-01, FR-EDIT-02, FR-EDIT-03, FR-EDIT-04, FR-EDIT-05, FR-EDIT-06, FR-EDIT-07, FR-EDIT-08, FR-EDIT-09, FR-EDIT-10, FR-EDIT-11, FR-EDIT-12, FR-EDIT-13, FR-EDIT-16, FR-EDIT-17, FR-EDIT-18, FR-BLOCK-09
- Tasks: editor view and Edit page button; reducer and working copy; sidebar list and settings modes; block registry endpoint and picker; add above and below; dnd-kit sortable plus keyboard move; duplicate; hide; autosave queue with retry; preview iframe, preview token for the editor, preview script (refresh, click-to-select, styles check); width and locale switchers; status badge; small-viewport message.
- Exit criteria: the POC checkboxes in section 9 pass, including the timed 1 s preview test.

### M2b: SEO, structured data and AI search

Pulled ahead of M3 at Safi's request on 2026-12-14.

- Builds: FR-SEO-01, FR-SEO-02, FR-SEO-03, FR-SEO-04, FR-SEO-05, FR-SITE-01, FR-SITE-02, FR-SITE-03, FR-SCHEMA-01, FR-SCHEMA-02, FR-SCHEMA-03, FR-SCHEMA-04, FR-SCHEMA-05, FR-SCHEMA-06, FR-BLOCK-08, FR-AIO-01, FR-AIO-02, FR-AIO-03
- Tasks: `atelier-site` global with tabs (moved from M4); two-tab page settings; SEO group with AI summary and opt-out; `generateMetadata` with hreflang and `x-default`; sitemap route with sources and dedupe, plus the XSL (FR-SITE-06, Should); robots route with AI crawler groups; port Filament's `Schema/Graph`, `StructuredData` and `PageTypes`; structured data fields per type; block `structuredData` with merge by `@id`; typed FAQ and breadcrumbs; `AtelierJsonLd` and `buildGraph`; `/llms.txt`; Markdown copies (FR-AIO-04, Should); the timed preview test against a production build in CI.
- Exit criteria: head tags verified per locale; sitemap honours noindex per locale; Google Rich Results Test parses a service page and an FAQ page with no errors; llms.txt and robots.txt honour the AI settings.

### M2c: responsive style settings

Safi's request on 2026-12-14, built after SEO and AIO.

- Builds: FR-RESP-01, FR-RESP-02, FR-RESP-03, FR-RESP-04, FR-RESP-05
- Tasks: the `{ desktop, tablet, mobile }` shape for `padding` and `background`; `hideOn` on every section; the `responsive.breakpoints` option; a scoped `<style>` per section with media queries, on the public page and in the preview; `responsiveField` for block fields as `--atelier-{name}` custom properties; the device-aware field component that follows the width switcher, with the inherited value, an override mark and reset; the section list marks sections hidden on a device; bundled blocks' style fields move to `responsiveField` when the block library lands (M5).
- Exit criteria: spacing differs at 1280, 820 and 390 px on the public page and in the preview; a mobile edit leaves desktop and tablet values alone; the public page still ships no plugin JavaScript.

### M3: editor complete and publishing

- Builds: FR-EDIT-14, FR-EDIT-15, FR-EDIT-19, FR-PUB-04, FR-PUB-05, FR-PUB-06
- Tasks: delete with confirmation; undo and redo history with coalescing and shortcuts; shortcuts help; revisions link and pruning; preview-link endpoint and toolbar button (FR-EDIT-20, Should); `access.publish` in the UI; scheduled publish when jobs exist (FR-PUB-07, Could, only if time allows).
- Exit criteria: ten-step undo and redo e2e passes; a share link works in a fresh browser context and 404s after expiry; Lina's test account can't publish when `access.publish` is admin-only, through UI or REST.

### M4: site details and menus

- Builds: FR-MENU-01, FR-MENU-02, FR-MENU-03, FR-MENU-04, FR-MENU-05
- Tasks: `atelier-menus` global generated from declared locations; Menus view with a two-level sortable tree, where items nest and promote by drag or by buttons; `getMenu`; `safeUrl` ported from Filament's `Url.php` with its test table.
- Exit criteria: menu edits show on the public site on save; renaming a linked page's slug updates the menu link; hostile URLs rejected.

### M5: block library

- Builds: FR-LIB-01, FR-LIB-02, FR-LIB-04, FR-LIB-05, FR-LIB-06, FR-LIB-07
- Tasks: the remaining 12 bundled blocks with Filament's keys in camelCase, Tailwind 4 with website template conventions, RTL-correct; component overrides; header and footer reading menus and site details; contact form gated on form-builder (test both plugin orders); raw HTML gated and access-limited; required alt text.
- Exit criteria: a fixture page with every bundled block renders in both locales; axe passes on it; Lighthouse mobile green on it.

### M6: page types and the collection block

- Builds: FR-TYPE-01, FR-TYPE-02, FR-TYPE-03, FR-TYPE-04, FR-TYPE-05, FR-TYPE-06, FR-LIB-03
- Tasks: `definePageType`; `pageType` select, conditional field groups, nav links to filtered lists (fallback: one custom list view per type); starter sections on create; prefixes and type index routes; allowed blocks per type; collection block with card components.
- Exit criteria: a `service` type gets its sidebar entry, fields, starter sections, `/services/x` and `/services` index, and a collection block lists services as cards.

### M7: redirects

- Builds: FR-SITE-04, FR-SITE-05
- Tasks: redirects collection and hook; redirect lookup in `resolvePage`. (The rest of the old M7 and all of M8 moved to M2b.)
- Exit criteria: two renames give single-hop 301s; unpublished target 404s.

### M9: admin language, quality bars and release

- Builds: FR-ADMIN-01, FR-ADMIN-02, FR-INSTALL-06
- Tasks: English and Arabic strings for every plugin screen, ported from Filament's `lang/`; English fallback wrapper; RTL check of the editor; full axe pass in both languages; NFR-01 and NFR-04 measurements with the scale seed; Lighthouse CI; licence check; README (install, writing a block, page types, layouts, tokens, menus, SEO, structured data, troubleshooting, "what 1.x won't break"); install timed by someone new; tag `payload-plugin`; publish `0.1.0`, then `1.0.0` after two months on Safi's own site.
- Exit criteria: every box in section 9 ticked; every NFR box ticked with its measured number in `PROGRESS.md`.

## 9. Acceptance criteria

POC proves the core idea: install and render, then edit with a live preview (M1 and M2). MVP is shippable v1 (M3 to M9).

### POC (M1 and M2)

- [ ] **FR-INSTALL-01** Karim installs the plugin from npm as `@binafold/payload-atelier` and enables it by adding one plugin call to `plugins` in `payload.config.ts`. Check: on a fresh `create-payload-app` project (blank template), `pnpm add @binafold/payload-atelier`, the plugin call, the three route files from FR-INSTALL-03 and deleting the template's `app/(frontend)/page.tsx` give a working Pages entry in the admin and a published page at its URL, with no other edits. On a site that uses Tailwind 4, one CSS import styles the bundled blocks; the blank template has no Tailwind, so its blocks render unstyled.
- [ ] **FR-INSTALL-02** The plugin works with every Payload database adapter (Postgres, SQLite, MongoDB) without adapter-specific code from Karim. Check: the end-to-end suite passes on each adapter. All of them, every release.
- [ ] **FR-INSTALL-03** Karim adds the public routes by creating three route files in the frontend (the catch-all page, `sitemap.xml` and `robots.txt`), each importing the site's Payload config and passing it to what the plugin provides. Check: with the three files in place, `/`, `/{slug}` and `/{locale}/{slug}` render Atelier pages, and both `/sitemap.xml` and `/robots.txt` respond. The host app's other routes still take priority.
- [ ] **FR-INSTALL-04** All plugin options are typed, so Karim gets autocomplete and type errors for blocks, page types, layouts, tokens, menu locations, sitemap sources and access overrides. Check: `tsc` fails on an unknown option. It also fails on a wrong type.
- [ ] **FR-INSTALL-05** Disabling the plugin (`enabled: false`) keeps its collections and fields in the schema, so data and migrations survive, while removing its admin views and public routes. Check: toggling `enabled` off and on loses no page data and generates no new migration.
- [ ] **FR-BLOCK-01** Karim defines a block type as one definition (key, label, icon, category, fields) and one React component, registered through the plugin's `blocks` option. Adding a block never means editing plugin code. Check: a new block written in the host app appears in the editor's section picker with a working settings form after a dev server reload.
- [ ] **FR-BLOCK-02** A block's settings form is built from standard Payload field configs, so any Payload field type (text, rich text, select, upload, relationship, array, group, all of them) works in a block. Check: a test block using each of those field types renders a working form in the editor and saves correctly.
- [ ] **FR-BLOCK-03** A block declares which of its fields are translated per locale; the rest are shared across locales. Arrays can be translated as a whole list. Check: changing a shared field in Arabic changes it in English; changing a translated field changes only the current locale.
- [ ] **FR-BLOCK-04** A block can declare default values used when it is added to a page. Check: defaults show in the form and the preview.
- [ ] **FR-BLOCK-05** A block can opt into shared section controls (background, vertical spacing) through a `supports` list, and gets those fields in its settings and the matching styles on its root element without writing them itself. Check: a block declaring `supports: ['background', 'padding']` shows both controls, and changing them changes the rendered section.
- [ ] **FR-BLOCK-06** The block component receives its fields already collapsed to the current locale, with translation fallback and token references resolved, plus the block id, the locale, an `editing` flag and its rendered children. Check: a component reading a translated field gets a plain string, and gets the default-locale value when the current locale is empty.
- [ ] **FR-BLOCK-07** A block type the registry doesn't know (removed from config, renamed) renders nothing on the public page and a visible warning in the editor, without throwing. Check: removing a block from config leaves pages using it rendering, minus that section, with a warning row in the editor.
- [ ] **FR-BLOCK-09** The editor labels each section by a field the block names as its label (usually its heading), falling back to the block's label. Check: a hero with heading "We build for the Gulf" shows that text in the section list, not "Hero" or "Block 4".
- [ ] **FR-LAYOUT-01** Karim registers one or more layouts (a shell around the blocks: navbar and footer, docs sidebar, bare) as React components, and sets a default. Check: both layouts render.
- [ ] **FR-LAYOUT-02** Lina picks a layout per page from a dropdown in page settings. The dropdown hides when only one layout exists. The choice is per page, shared by all locales. Check: switching a page's layout changes the shell in the preview and, after publish, on the public page.
- [ ] **FR-LAYOUT-03** A page naming a layout that no longer exists renders with the default layout instead of erroring. Check: remove a layout from config. Its pages still render, now with the default.
- [ ] **FR-TOKEN-01** The plugin ships default design tokens (colours, fonts, spacing, content widths), and Karim overrides any single token in plugin options without restating the group. Check: set only `color.primary`. Primary changes everywhere. Nothing else moves.
- [ ] **FR-TOKEN-02** Tokens reach the public page and the editor preview as CSS custom properties from the same place, so the two can't drift. Check: changing a token value changes both the preview and the public page, with no other edit.
- [ ] **FR-TOKEN-03** A block field can store a token reference (for example a background choice of `color.primary`) instead of a literal value, and it renders as the token's variable. Check: changing the token's value recolours every section that references it.
- [ ] **FR-TOKEN-04** The RTL font stack applies to any locale whose direction is RTL, keyed on `dir`, not on a locale code. Check: adding a Hebrew locale marked RTL gets the RTL font stack with no token change.
- [ ] **FR-EDIT-01** Lina opens a full-screen editor from a page's admin screen. It runs inside the Payload admin (same login, same theme in light or dark mode), without the admin's nav chrome. Check: the Edit page button opens the editor at its own admin URL, and the browser back button returns to the page.
- [ ] **FR-EDIT-02** The editor has one sidebar that lists sections, and a live preview beside it. Selecting a section swaps the sidebar to that section's settings form, with a back control. Check: clicking a section row shows its fields; Back returns to the list with the same row focused.
- [ ] **FR-EDIT-03** The preview renders the real page: the site's own layout, block components and stylesheet, from the draft data. Check: a style change in the site's CSS shows in the preview after a reload, with no plugin change.
- [ ] **FR-EDIT-04** The preview updates while Lina types, within 1 second of them pausing, without saving manually and without reloading the editor. Check: typing in a hero heading updates the preview within 1 s of the last keystroke (see NFR-01).
- [ ] **FR-EDIT-05** A preview update keeps the scroll position and doesn't flash unstyled content. Check: scrolled to the footer, editing the footer keeps the footer in view.
- [ ] **FR-EDIT-06** Lina switches the preview between fixed device widths (desktop, 820 px tablet, 390 px mobile), which Karim can change in options. Check: mobile is 390 px. Always.
- [ ] **FR-EDIT-07** Lina switches the editing locale from the toolbar. The preview and the translated fields follow it. The switcher hides when the site has one locale. Check: switching to Arabic shows Arabic values in the form and a right-to-left preview.
- [ ] **FR-EDIT-08** Clicking a section in the preview selects it in the sidebar. Check: click the FAQ, get its settings.
- [ ] **FR-EDIT-09** Lina adds a section from a picker that lists the allowed blocks grouped by category, with icons and labels, plus a thumbnail image for each block that provides one. Check: the picker shows each category once, with its blocks under it.
- [ ] **FR-EDIT-10** Lina inserts a new section at any position: above or below any existing section, as well as at the end. Check: "add below" on section 2 makes the new section third.
- [ ] **FR-EDIT-11** Lina reorders sections by drag and drop, and by move up and move down buttons that work from the keyboard. Check: both work.
- [ ] **FR-EDIT-12** Lina duplicates a section, which lands directly below the original with a new id. Check: editing the copy leaves the original alone.
- [ ] **FR-EDIT-13** Lina hides a section. Hidden sections stay in the editor (shown dimmed in the preview) and are absent from the public page. Check: a hidden section is missing from the published page's HTML.
- [ ] **FR-EDIT-16** Every change autosaves the draft about 2 seconds after the last edit. The toolbar shows the save state (saving, saved, failed). Check: closing the tab 3 seconds after an edit and reopening shows the edit.
- [ ] **FR-EDIT-17** The toolbar shows the page status (draft, published, published with unpublished changes) and a Publish button. Check: editing a published page changes the badge to "unpublished changes" until Publish.
- [ ] **FR-EDIT-18** Below 1024 px viewport width, the editor shows a "use a larger screen" message with a link to page settings. Check: at 900 px the message shows and the settings link works.
- [ ] **FR-I18N-01** The plugin uses the site's Payload localization config: its locales, default locale and each locale's RTL flag. One locale, or none, works. Check: a site with no localization config gets single-language pages with no locale switcher and no locale prefixes.
- [ ] **FR-I18N-02** All locales share one section order and structure per page. Translated values live inside the same sections. Check: reorder in English, and Arabic follows.
- [ ] **FR-I18N-03** The default locale lives at `/{slug}`; other locales at `/{locale}/{slug}`. Each locale has its own slug. Check: the About page answers at `/about` and `/ar/من-نحن`.
- [ ] **FR-I18N-04** A missing translation falls back to the default locale's value on the public page and in the preview. Check: an untranslated Arabic heading shows the English one. Never an empty tag.
- [ ] **FR-I18N-05** Every rendered page carries `lang` and `dir` for its locale. Check: the Arabic page has `lang="ar" dir="rtl"` on its root element.
- [ ] **FR-PUB-01** Editing never changes the live page. The public route serves only the last published version. Check: edit, don't publish, reload the public page: old content.
- [ ] **FR-PUB-02** Publish makes the current draft live. Unpublish takes the page offline (public 404) without deleting it. Check: both work from the toolbar. Both work from page settings.
- [ ] **FR-PUB-03** A page that has never been published returns 404 publicly. Check: 404.
- [ ] **FR-RENDER-01** Public pages are server-rendered: full content is in the initial HTML with JavaScript disabled, in every locale. Check: `curl` of a published page contains every visible section's text.
- [ ] **FR-RENDER-02** The plugin adds no client JavaScript to public pages. Any client JS comes from blocks that opt into it. Check: a page of bundled static blocks (hero, features, CTA) ships no JS from the plugin.
- [ ] **FR-RENDER-03** The plugin exports the pieces Karim needs to render outside the catch-all route: the page renderer, the head metadata generator, the tokens style tag and the JSON-LD component. Check: a custom route renders an Atelier page using only exported pieces.
- [ ] **FR-RENDER-04** The plugin exports a function that looks up a published page by path and locale, for Karim's own code. Check: calling it with `/ar/services/x` returns that page's published data.

### MVP (M2b to M9)

- [ ] **FR-RESP-01** Style settings hold a value per device, cascading desktop to tablet to mobile, from the same fixed scales; spacing and background are responsive. Check: large spacing on desktop and small on mobile renders large at 1280 px and small at 390 px; a tablet value with no mobile value applies at 820 and 390 px.
- [ ] **FR-RESP-02** Breakpoints come from options (default 1024 and 767 px) and render as CSS media queries scoped to each section, with no plugin JavaScript; the preview matches at each width. Check: the public HTML has no plugin script, and resizing across 1024 and 767 px switches the spacing.
- [ ] **FR-RESP-03** Responsive fields follow the editor's width switcher, show the inherited value, mark values set on this device and can reset them. Check: on Mobile, changing spacing changes only the mobile value; reset brings back the inherited value in the preview.
- [ ] **FR-RESP-04** A section can be hidden per device, separately from Hide; the preview dims it at that width. Check: hidden on mobile, it shows at 1280 and 820 px and is absent at 390 px; the section list marks it.
- [ ] **FR-RESP-05** Block authors mark their own select fields responsive with one helper and read them as CSS custom properties; bundled blocks use it for their style fields. Check: a hero centred on desktop and left on mobile renders that way at 1280 and 390 px.

- [ ] **FR-BLOCK-08** A block can contribute JSON-LD nodes built from its own fields (see FR-SCHEMA-04). Check: the bundled FAQ block adds an `FAQPage` node with no extra setup.
- [ ] **FR-LIB-01** The plugin ships 14 ready blocks, exported as `defaultBlocks`: hero, features, logo wall, testimonials, CTA, FAQ, rich text, image, gallery, collection, header, footer, contact form, raw HTML. Keys and field names match Filament Atelier where Payload allows. Check: each block can be added, edited in both locales and published. Each renders responsive markup. Each is correct in RTL.
- [ ] **FR-LIB-02** Bundled block components are styled with Tailwind utility classes and design token variables, and Karim can override any bundled block's component without forking the plugin. Check: passing a replacement component for `hero` renders the replacement everywhere, and the stored data still loads.
- [ ] **FR-LIB-03** The collection block lists published pages of one page type, rendered through that page type's own card component, with a limit and an order. Check: a collection block set to "services, 6, newest first" lists six published services as cards; unpublished ones don't appear.
- [ ] **FR-LIB-04** The contact form block renders a form built with the official `@payloadcms/plugin-form-builder`. Submissions, confirmation emails and the submissions list come from that plugin. The block appears in the picker only when that plugin is installed. Check: with form-builder installed, a form picked in the block submits, and the submission shows in Payload's form submissions list. Without form-builder, the block is absent and nothing errors.
- [ ] **FR-LIB-05** The raw HTML block is off by default. Karim turns it on in plugin options, and can limit it to users matching an access function. Check: with the option off, the block is absent from the picker; with it on and limited to admins, Lina's account can't add or edit it.
- [ ] **FR-LIB-06** The header and footer blocks render the menus from FR-MENU and the site name and logo from site details. Check: changing a menu item or the logo updates every page using the header, with no page publish.
- [ ] **FR-LIB-07** Bundled image fields require alt text, per locale when the image block is translated. Check: saving an image block with an empty alt in the default locale shows a validation error.
- [ ] **FR-TYPE-01** Karim defines a page type (for example services) as one definition: key, labels, custom fields, a URL prefix, starter sections, the blocks its picker offers, a card component, and a schema.org type. Check: registering a `service` page type adds a Services entry to the admin sidebar with its own list.
- [ ] **FR-TYPE-02** All page types share one pages collection and the same editor. The plain Pages list shows only untyped pages. Check: a service doesn't appear under Pages; it appears under Services and opens in the same editor.
- [ ] **FR-TYPE-03** A page type's custom fields are any Payload fields, translated or shared, and the block components and card component can read them. Check: a service's `price` field shows on its settings screen and its card.
- [ ] **FR-TYPE-04** A new page of a type starts with that type's starter sections. Check: creating a service opens the editor with the declared starter blocks in place.
- [ ] **FR-TYPE-05** A page of a type lives under its prefix (`/services/{slug}`). The prefix root (`/services`) renders a generated index of that type, unless the client built a page at that slug, which wins. Check: `/services` lists services; after creating a page with slug `services`, that page renders instead.
- [ ] **FR-TYPE-06** A page type can restrict which blocks its picker offers. Check: a type allowing only hero, rich text and FAQ shows only those three in its picker.
- [ ] **FR-EDIT-14** Lina deletes a section after a confirmation. Undo brings it back. Check: delete asks first; Ctrl/Cmd+Z right after restores it in place.
- [ ] **FR-EDIT-15** Undo and redo cover every change made in the editor session (field edits, add, delete, move, duplicate, hide), from toolbar buttons and Ctrl/Cmd+Z and Shift+Ctrl/Cmd+Z. Check: ten mixed changes undone one by one return the page to its opening state, and redo replays them.
- [ ] **FR-EDIT-19** Keyboard shortcuts: undo, redo, save now, and Escape to return from settings to the list. A shortcuts list is available from the toolbar. Check: each works. Each is listed.
- [ ] **FR-PUB-04** Every publish keeps a revision. Lina browses revisions, compares two, and restores one into the draft, from a revisions screen linked from the editor. Revisions are pruned to a configurable count (default 20 published versions). Check: restoring last week's revision puts its content in the draft, and the live page changes only after Publish.
- [ ] **FR-PUB-05** A signed, expiring preview link shows the current draft to anyone holding it, without a login. Expiry defaults to 24 hours and is configurable. Check: the link works in a private window; it returns 404 after expiry or when tampered with.
- [ ] **FR-PUB-06** Publish and unpublish respect `access.publish`, which defaults to the `update` rule. Check: with `access.publish` limited to admins, Lina's Publish button is disabled with a tooltip.
- [ ] **FR-SEO-01** Each page has a settings screen with two tabs. Content holds the title, slug, layout and page type fields. SEO & AIO holds, per locale: meta title, meta description, social share image, canonical URL, a noindex toggle, an exclude-from-sitemap toggle, the AI summary and the AI opt-out, plus the structured data fields. Check: each field saves per locale and shows on that locale's public page.
- [ ] **FR-SEO-02** Every public page renders title, meta description, canonical, Open Graph and Twitter tags, and `hreflang` links to every published locale plus `x-default`. Check: the head of a bilingual page contains all of these, with absolute URLs.
- [ ] **FR-SEO-03** Meta title falls back to the page title, and the share image to a site default from site details. Check: no meta title, so `<title>` uses the page title.
- [ ] **FR-SEO-04** Noindex adds `robots: noindex` and removes the page from the sitemap, per locale. Check: noindex on Arabic only leaves English in the sitemap.
- [ ] **FR-SEO-05** Slugs are unique per locale, and slug fields explain themselves to a non-technical user (a help text and a URL preview). Check: saving a duplicate slug in the same locale shows a validation error naming the clashing page.
- [ ] **FR-SITE-01** `/sitemap.xml` lists every published, indexable page in every locale, with alternates and `lastmod`, generated per request. Check: publish, and it's in the sitemap. No cache to clear.
- [ ] **FR-SITE-02** Karim adds URLs the plugin doesn't own (blog posts, product routes) through sitemap source functions in options. Sources run when the sitemap is requested. URLs are deduplicated. Check: a source returning blog post URLs puts them in the sitemap.
- [ ] **FR-SITE-03** `/robots.txt` points at the sitemap and disallows the admin and preview routes, unless the site serves its own `robots.txt`. Check: the default output contains the sitemap URL and `Disallow: /admin`.
- [ ] **FR-SITE-04** Changing a published page's slug writes a 301 from the old URL to the page. A page renamed twice sends both old URLs to its current URL, with no chain. Check: after two renames, both old URLs 301 to the current one in a single hop.
- [ ] **FR-SITE-05** A redirect to an unpublished page returns 404 instead of redirecting. Check: unpublish the target; old URLs 404.
- [ ] **FR-SCHEMA-01** A Site details screen holds the organisation: name, logo, social profiles, address, opening hours, contact points, and an optional LocalBusiness subtype. Check: each field reaches the graph.
- [ ] **FR-SCHEMA-02** Every public page emits one JSON-LD graph: Organization (or the subtype), WebSite, WebPage, a BreadcrumbList from the slug path, and the page's structured data type, linked by `@id`. Check: Google's Rich Results Test parses a service page's graph with no errors.
- [ ] **FR-SCHEMA-03** Page settings offer a structured data type from ten: standard, about, contact, listing, article, service, product, event, person, job vacancy. Picking one reveals only the fields it needs, and reuses page data (title, dates) instead of asking twice. Check: picking "service" reveals service fields and emits a `Service` node linked through `mainEntity`.
- [ ] **FR-SCHEMA-04** Blocks can contribute nodes; nodes sharing an `@id` merge, so two FAQ blocks make one `FAQPage`. Check: a page with two FAQ blocks emits one `FAQPage` with all questions.
- [ ] **FR-SCHEMA-05** FAQ entries and breadcrumbs can be typed per locale on page settings. Typed entries win over block-derived ones. Check: a question typed and also block-derived is listed once.
- [ ] **FR-SCHEMA-06** Karim's own routes (a blog post page) can emit the same graph with their own nodes added, through an exported helper or component. Check: a blog route using the helper emits Organization and WebSite plus its Article node, with the publisher pointing at the shared Organization `@id`.
- [ ] **FR-AIO-01** `/llms.txt` lists the site's published, indexable pages for AI tools: the site name and description, then per locale each page's title, absolute URL and AI summary. Check: a published page with a summary appears with its link and summary; a draft, a noindex page and an opted-out page don't.
- [ ] **FR-AIO-02** Site details hold an AI crawler setting (allow all, or block chosen AI crawlers), which adds a `Disallow: /` group per blocked user agent to robots.txt; a page can opt out of AI use. Check: blocking GPTBot adds `User-agent: GPTBot` and `Disallow: /`; an opted-out page is missing from llms.txt.
- [ ] **FR-AIO-03** Each page has a short AI summary per locale, used in llms.txt, as the WebPage description in the graph, and as the meta description when that's empty. Check: with no meta description, the meta description holds the summary and the WebPage node carries it.
- [ ] **FR-MENU-01** Karim declares named menu locations (for example `main`, `footer`) in options, each with a maximum nesting depth (default 1 level of children). Check: both show on the Menus screen.
- [ ] **FR-MENU-02** Lina edits each location's items from a Menus screen: add, edit, drag to reorder, nest one level, promote back out, hide without deleting, delete with confirmation. Check: each action shows on the public site straight away, because menus have no publish step and the public header reads the saved menu on every request.
- [ ] **FR-MENU-03** A menu item links to an Atelier page (following its slug per locale) or to a custom URL, with a per-locale label and an open-in-new-tab option. Check: renaming a linked page's slug updates the menu link with no menu edit.
- [ ] **FR-MENU-04** Menu data is available to any component through an exported function that returns a location's tree for a locale, with hidden items removed. Check: a custom header renders `main`.
- [ ] **FR-MENU-05** Unsafe URLs (`javascript:` and similar) are rejected on save and never rendered. Check: saving `javascript:alert(1)` as a URL fails validation.
- [ ] **FR-ADMIN-01** The editor and every screen the plugin adds are translated into English and Arabic, following Payload's admin language. In Arabic the editor runs right to left. Check: switching the admin language to Arabic shows the editor in Arabic and mirrored.
- [ ] **FR-ADMIN-02** A string missing from a translation falls back to English. Translations live in one file per language that contributors can add to. Check: delete a key from the Arabic file. The English string shows.

### Non-functional

- [ ] **NFR-01** Performance (editor): the preview updates within 1 s of the user pausing typing, for a 12-section page, on a 2021 M1 MacBook (16 GB) running `next dev` with SQLite. Server render of that page for the preview under 300 ms in a production build.
- [ ] **NFR-02** Performance (public): a published page built from bundled blocks scores green Core Web Vitals in Lighthouse mobile (LCP at most 2.5 s, CLS at most 0.1, TBT under 200 ms) on a production build. The plugin adds 0 KB of client JS to public pages (FR-RENDER-02).
- [ ] **NFR-03** Security: no stored HTML from rich text is rendered unescaped except through Payload's own rich text converters; the raw HTML block is opt-in (FR-LIB-05); every URL a client can type goes through one safe-URL check before it reaches an `href`; preview tokens are signed and expire; every plugin endpoint checks Payload access.
- [ ] **NFR-04** Scale: 1,000 pages with 40 sections each across 3 locales without the admin list, the editor or the sitemap degrading past the NFR-01 and NFR-02 targets. Sitemap generation for 3,000 URLs under 2 s.
- [ ] **NFR-05** Compatibility: the supported Payload 3.x range (floor set in Stage 4), Next.js 16, Node per Payload's minimum; every Payload database adapter (Postgres, SQLite, MongoDB); editor in current desktop Chrome or Safari, plus Firefox.
- [ ] **NFR-06** Accessibility and locale: WCAG 2.2 AA for the editor and the markup of all 14 bundled blocks: keyboard path for every drag, focus moves on sidebar swap, labelled icon buttons, visible focus, colour contrast. Editor UI in English and Arabic, mirrored in Arabic.
- [ ] **NFR-07** Public API stability: semantic versioning on a named public surface (plugin options, the definition shapes for blocks and page types, exported components and functions, plus collection and field names). Everything else is internal.
- [ ] **NFR-08** Install footprint: no peer dependencies beyond Payload, Next.js and React already in the host; no build step for the consumer beyond their normal `next build`; no patching of host files other than the route file.
- [ ] **NFR-09** Licensing: MIT, and every runtime dependency MIT-compatible.


## 10. Standard states

- Undo and redo : FR-EDIT-15.
- Empty states : empty page prompt in the editor; empty collection block placeholder in the editor only; empty menu location; empty revisions list (Payload's view).
- Loading and progress : preview loading bar; save state in the toolbar (FR-EDIT-16).
- Error states : autosave failure with retry and in-memory edits (FR-EDIT-16); block render error box in the editor, nothing publicly (FR-BLOCK-07); field validation errors; unknown block warning.
- Confirm before destructive actions : section delete (FR-EDIT-14), menu item delete (FR-MENU-02), unpublish, restoring a revision over unpublished changes. Page delete uses Payload's confirmation.
- Autosave : FR-EDIT-16. Every edit.
- Search and filter : Payload's list search and `pageType` filter; picker search over 12 blocks (FR-EDIT-09).
- Keyboard shortcuts : FR-EDIT-19. Listed in the toolbar.
- Persistent settings : preview width and sidebar width in `localStorage`.
- First run : empty-page prompt and the README. Guided tour out of scope.
- Bad connection : autosave retries 1 s, 2 s, 4 s, then warns; edits kept while the tab is open. Offline editing out of scope.
- Permissions per role : Payload access, FR-PUB-06, FR-LIB-05.
- Notifications : out of scope. Nobody asked.
- Import and export : out of scope (Payload's API exports JSON; cross-page copy is v2).
- Delete and restore : Payload trash if the host enables it; undo for sections; revisions for published content (FR-PUB-04).
- Audit log : revisions record who published and when. Full audit log out of scope.
- Multi-language and RTL : FR-I18N-01 to FR-I18N-05, FR-ADMIN-01.
- Accessibility : NFR-06.
- Mobile layout : responsive bundled blocks (FR-LIB-01). The editor needs 1024 px (FR-EDIT-18), because a sidebar beside a 390 px phone preview won't fit on anything narrower, and Lina edits on a laptop anyway.
- Rate limits : one preview refresh in flight; signed preview links; nothing else applies.

## 11. Out of scope for MVP

Don't build these. Even the easy-looking ones.

- Creating block types from the admin (v2 at the earliest).
- Free styling: colour pickers, arbitrary spacing, layout grids (never). Per-device values pick from the same fixed scales.
- Different text or images per device (never; responsive settings change style only).
- Editing text directly on the canvas (not planned).
- Block patterns and synced blocks, plus copy and paste between pages (v2).
- Block transforms (not planned).
- Multi-select and bulk section actions (v2).
- Per-locale section order (never in v1).
- Multi-tenancy (not planned).
- Headless frontends outside the Payload app (not supported).
- Animation (belongs to block authors).
- Guided tour, notifications, full audit log, offline editing.
- Admin UI languages beyond English and Arabic (after v1, from contributors).
- Review schema from testimonials (Google ignores self-published reviews).
- Caching of public pages (add `revalidatePath` on publish only if NFR-02 fails).
- `@payloadcms/plugin-seo`, `@payloadcms/plugin-redirects`, `next-sitemap` (replaced by own code, see Stage 4).

## 12. Top risks and mitigations

1. Editor form in a custom view (no official v3 example) : M0 spike 1; fallback mounts Payload's native document form for the selected row. Stop and tell Safi if the fallback is needed.
2. Preview latency over 1 s : M0 spike 2; fallback shorter debounce and no hooks on autosave writes.
3. Adapter differences in per-locale uniqueness and localized fields in blocks : M0 spike 3; fallback query-based uniqueness; integration matrix on every PR.
4. Undocumented `@payloadcms/ui` APIs changing in a minor : one adapter module (`src/admin/payload-ui.ts`), `^3.96` range, weekly CI against `payload@latest`.
5. Silent Tailwind misconfiguration : preview script checks for a known Atelier class rule and the editor shows a banner; README says it first.
6. Version rows piling up from 500 ms saves : M0 spike 4; fallback pruning hook.
7. Plugin order with form-builder : M5 tests both orders.
8. Page type nav links losing their filter : M6 fallback to one custom list view per type.

## 13. Instructions for Claude Code

- Build milestone by milestone, in order. Finish M0 before any feature work.
- Keep a `PROGRESS.md` at the repo root: milestone status, decisions made, deviations from this spec and why, and every measured number (M0 spikes, NFR results).
- At the end of each milestone, run the tests, including `pnpm atelier`, `pnpm build` and `pnpm test:e2e` in `examples/website/`, and tick the acceptance boxes it covers. Don't move on with a failing box.
- Don't add features outside this spec. If something seems missing, note it in `PROGRESS.md` and ask.
- If a spec decision turns out wrong in practice, stop. Explain why. Don't silently swap a stack choice.
- Commit after each milestone with a message naming the milestone.
- Keep secrets out of the repo. The plugin reads only `PAYLOAD_SECRET` and the server URL through Payload; `dev/.env.example` lists dev variables with placeholder values.
- Use Filament Atelier at `/Users/safi/Documents/Safi/Projects/atelier` as the behavioural reference for ported pieces (graph builder, `Url.php`, token defaults, sitemap XSL, translations, block fields). Port, never import.
- Follow Safi's writing rules in every doc, comment and commit: plain English, sentence-case headings, no em dashes, straight quotes.

---

*Companion files in `docs/spec/`: 01-product, 02-users, 03-requirements, 04-tech-decisions, 05-tech-requirements. This build spec is the entry point.*
