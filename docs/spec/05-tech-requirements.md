# Technical requirements

Status: signed off 2026-12-13

> Changes: 2026-12-14, menus: editing defaults to the publish rule when `access.menus` isn't set, because a menu save is live with no publish step; and the stored menus are readable only by admin-panel users (not members of another auth collection), since they hold hidden items and links to unpublished pages. Both came from a security review of M4.
> Changes: 2026-12-14, the page's `schema` group is renamed `structuredData`. CI on MongoDB failed to save pages: `schema` is a Mongoose document property. Breadcrumbs also offer a `none` mode, as in Filament.
> Changes: 2026-12-14, responsive style settings: the `{ desktop, tablet, mobile }` shape for responsive controls, `hideOn` on every section, the `responsive.breakpoints` option and the `responsiveField` helper (FR-RESP in 03).
> Changes: 2026-12-14, AIO fields (`seo.aiSummary`, `seo.aiExclude`, site `description` and `aiCrawlers`), the `atelierLlms` and `atelierMarkdown` route exports, and the two-tab settings screen (FR-AIO and FR-SEO-01 in 03).
> Changes: 2026-12-14, preview tokens also carry the minting user, and the preview reads the page as that user instead of with access checks off. A security review found that the old read populated related documents with access checks off too.
> Changes: 2026-12-14, `defineBlock` takes an optional `thumbnail` (image URL) that the picker shows (FR-EDIT-09 in 03).
> Changes: 2026-12-13, added `examples/website/`: Payload's website template (3.96.0, SQLite) with the plugin installed from the `pnpm pack` tarball, on port 3001. `dev/` reads `src/` through tsconfig paths, so only a separate host app tests the compiled `dist/`, the package exports and the peer dependencies, and a production `next build`. It complements the CI install smoke test on a fresh blank-template project (FR-INSTALL-01); it doesn't replace it. Safi asked for an example project to build and test the plugin.

The engineering blueprint. Tech context: a Payload 3.96+ plugin (`@binafold/payload-atelier`) in the host's Next.js 16 app. It stores everything in Payload collections and globals, edits in a custom admin view built from `@payloadcms/ui` and dnd-kit, and renders public pages with React Server Components styled by Tailwind 4 (Stage 4).

> Changes: 2026-12-13, `layout`, `pageType` and the `background` shared control are text fields holding a registered key, not selects (see 04).
> Changes: 2026-12-13, route files pass the host config to `atelierPage`, `atelierSitemap` and `atelierRobots` instead of re-exporting (see 04).

## Architecture

```
 Host Next.js app (one deploy)
 +---------------------------------------------------------------------+
 |  /admin  (Payload admin, @payloadcms/next)                          |
 |    native list + edit views for atelier-pages, atelier-redirects    |
 |    custom views:  Editor  /admin/atelier/:collection/:id            |
 |                   Menus   /admin/atelier/menus                      |
 |         |  save draft (Local API via server function / REST)        |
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

The keystone is the block registry built at config time. `atelier(options)` takes the block definitions and turns each into two things from one source: a Payload block config (fields, with `localized` set from the definition's translated list and the shared controls appended) and a render entry (the React component plus `supports`, label field and structured-data function). The admin form, the stored data, the preview and the public page all read from that one registry. A block can't render differently in the preview, because there is no second renderer.

## Data models

Conventions:

- IDs come from the database adapter (integer or UUID on Postgres and SQLite, ObjectId on Mongo). Code treats them as `string | number` and never assumes a shape.
- `createdAt` and `updatedAt` from Payload on every collection and global. Times stored as ISO 8601 UTC. Opening hours stored as `HH:mm` 24-hour strings in the site's time zone, which is a field on site details.
- Localized fields use Payload `localized: true`. Reads use `fallbackLocale` set to the default locale (FR-I18N-04).
- Deletes: hard delete, unless the host enables Payload trash on `atelier-pages` (supported, not required). Revisions use Payload versions.
- No tenancy.

### atelier-pages (collection)

Versions: `{ drafts: { autosave: { interval: 500 }, schedulePublish: true only when the host configures jobs }, maxPerDoc: options.revisions.keep (default 20) }`.

| Field | Type | Notes |
|-------|------|-------|
| id | adapter default | primary key |
| title | text | required, localized. Admin title; meta title falls back to it |
| pageType | text | values from registered page types plus `null` for untyped; indexed; read-only after create |
| layout | text | a key from `options.layouts`, unknown keys saved as the default; hidden when one layout exists; unknown key falls back to default at render |
| slug | slug field | localized, unique per locale (verified in M0, fallback `beforeValidate` query check) |
| path | text | localized, indexed, computed in `beforeChange`: `/` + type prefix + slug; `/` for the home page |
| isHome | checkbox | at most one per site, enforced in `beforeValidate`; renders at `/` and `/{locale}` |
| sections | blocks | not localized; one block config per registered block; each row has `id`, `blockType`, `hidden` (checkbox), `hideOn` (select, many: `desktop`, `tablet`, `mobile`), shared controls (responsive: `padding` and `background` are `{ desktop, tablet, mobile }` groups), block fields |
| typeFields | group | one group per page type, shown with `admin.condition` on `pageType`; fields from the type definition, each `localized` as declared |
| seo | group, localized | `metaTitle` (text, 70 char soft limit), `metaDescription` (textarea, 160 soft limit), `shareImage` (upload to media collection), `canonical` (text, safe URL), `noindex` (checkbox), `excludeFromSitemap` (checkbox), `aiSummary` (textarea, 300 char soft limit, FR-AIO-03), `aiExclude` (checkbox, FR-AIO-02) |
| structuredData | group | `type` (select of 10, default `standard`); `data` (fields per type, shown by condition, listed below); `faq` (array, localized: `question`, `answer`); `breadcrumbs` (group: `mode` select `auto` or `custom`, `items` array localized: `label`, `url`). Named `structuredData`, not `schema`: on MongoDB `schema` is a Mongoose document property and saving fails. Its selects carry short `enumName`s, since the default Postgres enum names pass 63 characters |
| _status | Payload | `draft` or `published`, managed by Payload versions |
| firstPublishedAt | date | set once in `afterChange` on first publish; used for JSON-LD `datePublished` |
| lastPublishedAt | date | set on every publish; used for sitemap `lastmod` |

Structured data fields by type, ported from Filament's `Schema/PageTypes.php`. Article: `author`, `publishedAt`. Service: `serviceType`, `areaServed`, `price`, `currency`. Product: `brand`, `sku`, `price`, `currency`, `availability`, `condition`, `priceValidUntil`. Event: `start`, `end`, `location`, `locationAddress`, `attendance`, `status`. Person: `name`, `jobTitle`, `sameAs`. Job vacancy: `postedAt`, `validThrough`, `employmentType`, `salary`, `salaryUnit`, `currency`, `remote`, `country`. The other four types (standard, about, contact, listing) need none. Names come from the page title and dates from publishing, never asked twice (FR-SCHEMA-03).

Indexes: `path` per locale, `pageType`, `_status`, `isHome`.

### atelier-redirects (collection)

| Field | Type | Notes |
|-------|------|-------|
| id | adapter default | |
| fromPath | text | required, indexed, normalised (leading slash, no trailing slash, lowercase percent-encoding) |
| locale | text | required; one of the configured locales, or `default` for single-language sites |
| page | relationship to atelier-pages | required, `onDelete` cascade through an `afterDelete` hook (Payload has no FK cascade on Mongo) |
| createdAt | date | Payload |

Unique on `(fromPath, locale)`, enforced in `beforeValidate` (same reason as slugs). Written only by the `afterChange` hook on `atelier-pages` when a published page's `path` changes in a locale (FR-SITE-04). Admins can list and delete them in the native admin. A redirect whose `fromPath` equals a live page's current path is deleted when that page publishes, so renaming back doesn't loop.

### atelier-site (global)

| Field | Type | Notes |
|-------|------|-------|
| name | text | localized, required; WebSite and Organization `name` |
| legalName | text | |
| type | select | `Organization` or a LocalBusiness subtype list ported from Filament |
| url | text | safe URL; defaults to `serverURL` |
| logo | upload | media collection |
| defaultShareImage | upload | media collection (FR-SEO-03) |
| sameAs | array | `url`, safe URL |
| email, telephone | text | |
| address | group | localized: `street`, `locality`, `region`, `postalCode`, `country` |
| geo | group | `latitude`, `longitude` (number) |
| openingHours | array | `days` (select, many), `opens`, `closes` (HH:mm) |
| timeZone | text | IANA zone, default `UTC` |
| contactPoints | array | `type`, `telephone`, `email`, `languages` |
| areaServed, priceRange, foundingDate, employees, taxId, vatId | text or number | optional organisation details, as Filament |
| description | textarea | localized; WebSite description and the `/llms.txt` summary line (FR-AIO-01) |
| aiCrawlers | group | `mode` (select `allow` or `block`, default `allow`); `blocked` (select, many, options from `src/lib/aiCrawlers.ts` plus `options.aiCrawlers`) (FR-AIO-02) |

### atelier-menus (global)

| Field | Type | Notes |
|-------|------|-------|
| locations | group | one sub-field per declared location key (FR-MENU-01) |
| locations.{key} | array of item | |
| item.label | text | localized, required |
| item.linkType | select | `page` or `url` |
| item.page | relationship to atelier-pages | when `page`; URL follows the page's path per locale |
| item.url | text | localized, when `url`; safe URL check on save (FR-MENU-05) |
| item.newTab | checkbox | |
| item.hidden | checkbox | |
| item.children | array of item | present up to the location's `depth` (default 1); deeper levels not generated |

### Block row (inside sections)

Every row: `id` (Payload row id, stable), `blockType` (registry key), `hidden` (checkbox, default false), shared controls per `supports` (`background`: text holding a colour token key, empty for none; `padding`: select `none | tight | normal | loose`, mapping to Filament's values), then the block's own fields.

Bundled block fields, keys matching Filament (FR-LIB-01). Translated fields marked (L):

- hero: `eyebrow` (L), `heading` (L), `subheading` (L), `ctaLabel` (L), `ctaUrl`, `image` (upload), `align` (select)
- features: `heading` (L), `subheading` (L), `columns` (select 2 to 4), `items` (array, L: `icon`, `title`, `body`)
- logoWall: `heading` (L), `logos` (array: `image`, `name`, `url`)
- testimonials: `heading` (L), `items` (array, L: `quote`, `name`, `role`, `avatar`)
- cta: `heading` (L), `body` (L), `ctaLabel` (L), `ctaUrl`
- faq: `heading` (L), `items` (array, L: `question`, `answer`)
- richText: `heading` (L), `body` (richText, L, host Lexical config)
- image: `image` (upload, required), `alt` (L, required), `caption` (L), `width` (select `container | wide | full`)
- gallery: `heading` (L), `columns` (select), `images` (array: `image`, `alt` (L, required))
- collection: `pageType` (select of registered types), `heading` (L), `source` (`latest | manual`), `pages` (relationship many, when manual), `order` (select), `limit` (number, 1 to 24), `columns` (select), `empty` (L, editor-only placeholder text)
- header: `menu` (select of menu locations), `showLogo` (checkbox), `ctaLabel` (L), `ctaUrl`
- footer: `menus` (select many of menu locations), `note` (L, textarea), `showSocial` (checkbox)
- contactForm: `heading` (L), `form` (relationship to form-builder `forms`). Registered only when that collection exists
- rawHtml: `html` (code field, language html). Registered only when `options.rawHtml.enabled`; field-level `access.update` from `options.rawHtml.access`

Filament's snake_case keys become camelCase (`cta_label` to `ctaLabel`) because Payload field names are camelCase by convention. The concept matches, the spelling doesn't (Stage 1, assumption 9: no data portability promised).

## API / command surface

Style: a typed TypeScript API (plugin options, definitions, exported functions and components) plus a few Payload custom endpoints under `/api/atelier/*`. Admin data writes go through Payload's own REST and Local API with Payload's access control. Errors from custom endpoints use Payload's `APIError` shape: `{ errors: [{ message }] }` with an HTTP status.

### Plugin options (FR-INSTALL-04)

- **`atelier(options): Plugin`** : `enabled`, `blocks` (definitions), `pageTypes`, `layouts`, `defaultLayout`, `tokens` (partial overrides), `menus` (`{ [key]: { label, depth } }`), `sitemap` (source functions), `mediaCollection` (default `media`), `collectionSlug` (default `atelier-pages`), `access` (`read`, `create`, `update`, `delete`, `publish`, `site`, `menus`), `preview` (`widths`, `linkExpiry`), `responsive` (`breakpoints: { tablet, mobile }`, default 1024 and 767), `revisions.keep`, `rawHtml` (`enabled`, `access`), `overrides` (component replacement per bundled block key).

### Definition helpers (FR-BLOCK-01, FR-TYPE-01)

- **`defineBlock({ slug, label, icon, category, fields, translated, supports, defaults, labelField, component, thumbnail?, structuredData?, toMarkdown?, allowedChildren? })`** : returns a typed block definition. `fields` are Payload `Field[]`. `component` is a server component receiving `BlockProps` (FR-BLOCK-06). `thumbnail` is an image URL (a public path or a data URI) for the picker (FR-EDIT-09). `toMarkdown(props) -> string` gives the block's Markdown for `/md` copies (FR-AIO-04).
- **`definePageType({ slug, labels, fields, translated, prefix, starterSections, allowedBlocks, card, schemaType, indexComponent? })`** : returns a typed page type.
- **`defineLayout({ label, component })`** : a server component receiving `{ children, page, locale, preview }`.
- **`defaultBlocks`** : the 14 bundled definitions (contact form and raw HTML gated as above).

- **`responsiveField(field)`** : wraps a block's select field so it stores `{ desktop, tablet?, mobile? }` and renders as the `--atelier-{name}` custom property on the section, per device (FR-RESP-05). Plain stored values read as the desktop value.

`BlockProps<T>`: `{ data: T` (collapsed to locale, fallback applied, tokens resolved, uploads populated)`, id, locale, editing, children, shared: { className, style, 'data-atelier-block' } }`. Responsive shared controls and `hideOn` reach the page as a scoped `<style>` element rendered beside the section, not through `style` (FR-RESP-02).

### Render exports (`@binafold/payload-atelier/rsc` and `/next`)

- **`AtelierPage`** and **`generateMetadata`** : the catch-all page and metadata (FR-INSTALL-03, FR-SEO-02). Auth: public; draft only with a valid preview token.
- **`atelierSitemap(config)`** (`GET`) : XML sitemap with XSL line (FR-SITE-01, FR-SITE-02, FR-SITE-06). Public.
- **`atelierRobots(config)`** (`GET`) : robots.txt, plus one `Disallow: /` group per blocked AI crawler (FR-SITE-03, FR-AIO-02). Public.
- **`atelierLlms(config)`** (`GET`) : `/llms.txt` from published, indexable, not opted-out pages, grouped by locale (FR-AIO-01). Public.
- **`atelierMarkdown(config)`** (`GET`) : the published page at `/md/{path}` as `text/markdown`, 404 for drafts and opted-out pages (FR-AIO-04). Public.
- **`resolvePage({ path, locale, draft }) -> ResolvedPage | Redirect | TypeIndex | null`** : the lookup the page uses, exported for host code (FR-RENDER-04).
- **`RenderBlocks({ sections, locale, editing })`**, **`AtelierTokens()`**, **`AtelierJsonLd({ page?, nodes? })`**, **`buildGraph()`** : building blocks for custom routes (FR-RENDER-03, FR-SCHEMA-06).
- **`getMenu(location, locale) -> MenuItem[]`** : resolved tree, hidden items removed (FR-MENU-04).
- **`safeUrl(input) -> string | null`** : the shared URL check (NFR-03).

### Custom endpoints

- **`POST /api/atelier/preview-link`** `{ pageId, locale } -> { url, expiresAt }` : signs a share link (FR-PUB-05). Auth: `update` on the page. Errors: 403, 404.
- **`POST /api/atelier/publish`** `{ pageId } -> { status }` and **`POST /api/atelier/unpublish`** : thin wrappers that check `access.publish` and call Payload's update with `_status` (FR-PUB-02, FR-PUB-06). Auth: `access.publish`. Errors: 403, 404, 409 when the draft fails validation (field errors returned).
- **`GET /api/atelier/block-registry`** `-> [{ slug, label, icon, thumbnail, category, labelField, supports }]` : what the editor picker shows, filtered by page type (FR-EDIT-09, FR-TYPE-06). Auth: logged in.

Draft saves use Payload's own `PATCH /api/{collection}/{id}?draft=true&autosave=true`, so Payload's own validation and access checks run, hooks included (FR-EDIT-16).

## Permissions

Enforced in Payload access functions on the collections and globals, and in the three custom endpoints. Defaults when the host passes nothing:

| Action | Default rule | Where enforced |
|--------|--------------|----------------|
| Read published page | anyone | `atelier-pages` `read` returns `{ _status: { equals: 'published' } }` for anonymous |
| Read draft | logged-in user, or a valid preview token for that page | `read` access plus token check in `resolvePage` |
| Create, update, delete page | logged-in user | collection access |
| Publish, unpublish | `access.publish`, default the `update` rule | `beforeChange` hook rejects `_status: 'published'` and the publish endpoints check it |
| Edit raw HTML field | `options.rawHtml.access`, default admins only via `update` | field-level access |
| Edit site details | `access.site`, default logged-in user | global access |
| Edit menus | `access.menus`, default `access.publish`, then an admin-panel user | global access; reading the stored menus also needs an admin-panel user, and `getMenu` is the public view |
| Delete redirect | `update` on pages | collection access |

## Screens and key components

### Editor (custom view)

- **Purpose:** edit one page's sections with a live preview (FR-EDIT-01 to FR-EDIT-20).
- **Components:**
  - Toolbar: back link, page title, status badge (draft, published, unpublished changes), save state (saving, saved, failed), undo and redo buttons, width switcher, locale switcher (hidden for one locale), preview link button, revisions link (to Payload's versions view), shortcuts help, Publish.
  - Sidebar, list mode: sortable section rows (drag handle, label from `labelField`, hidden toggle, menu with move up, move down, duplicate, delete, add above, add below), "Add section" at the end.
  - Sidebar, settings mode: back button, block label, Payload `Form` plus `RenderFields` for the row's fields in the current locale, shared controls at the bottom.
  - Block picker: a modal of allowed blocks grouped by category, with search over 12 blocks.
  - Preview: iframe at a fixed width, with a thin loading bar during refresh.
- **States:** empty page ("Add your first section"); loading (skeleton sidebar, loading bar); save failed (toolbar warning, retry with backoff, warning after 3 failures, edits kept in memory); unknown block row (warning row, not editable); viewport under 1024 px (message with a link to page settings); Tailwind styles missing (banner).

### Page settings (Payload native edit view)

- **Purpose:** title, page type fields, layout, per-locale slug and SEO, structured data (FR-SEO-01, FR-SCHEMA-03, FR-SCHEMA-05).
- **Components:** Payload's edit view with two tabs: Content (title, slug, layout, home page, page type fields) and SEO & AIO (the `seo` group and the `structuredData` group), plus an "Edit page" button and a "View live" link in the header. Sections are hidden here (`admin.hidden`), edited only in the editor.
- **States:** Payload's own.

### Pages and page type lists (Payload native list view)

- **Purpose:** find and create pages (FR-TYPE-02).
- **Components:** Payload's list, with a `pageType` filter. Each page type's nav link opens the list filtered to it; "Create new" on a filtered list presets `pageType` and seeds the starter sections (FR-TYPE-04).
- **States:** Payload's own empty and loading states.

### Menus (custom view)

- **Purpose:** edit the items of each declared location (FR-MENU-02).
- **Components:** location tabs, a sortable tree (same dnd-kit sortable as the editor list, two levels), an item form drawer (label per locale, link type, page picker or URL, new tab, hidden), locale switcher, save button. Menus save explicitly; there's no draft state.
- **States:** empty location ("No items yet"), saving, validation error on a URL, unsaved-changes prompt on leave.

### Site details (Payload native global view)

- **Purpose:** organisation data (FR-SCHEMA-01). Grouped into tabs: Identity, Contact, Address and hours, Legal.

### Revisions (Payload native versions view)

- **Purpose:** compare revisions and restore one (FR-PUB-04). Linked from the editor toolbar. Restore writes to the draft; the toolbar badge shows "unpublished changes" afterwards.

### Public page (catch-all route)

- **Purpose:** render a published page (FR-RENDER-01). Layout, then `AtelierTokens`, then `AtelierJsonLd`, then the blocks.
- **States:** found; redirect (301); type index; not found (`notFound()`, the host's `not-found.tsx`); preview with a valid token (draft data, preview script loaded, hidden sections dimmed); preview with a bad or expired token (404).

## State management

- The source of truth is the database through Payload. The published page is the main document; the draft is the latest version (Stage 4).
- The editor holds the working copy of the page in a React reducer: `{ sections, locale, selectedId, history: { past, future }, saveState }`. Payload's `Form` for the selected row is controlled from this state, so switching rows or locales re-mounts the form from the working copy.
- Saving: a change marks the working copy dirty, and a 500 ms debounce triggers `PATCH ...?draft=true&autosave=true` with the whole `sections` value plus the current locale. One save in flight at a time. A change during a save queues one follow-up save. On success the editor posts `atelier:refresh` to the iframe.
- Undo and redo live only in the editor reducer (snapshots, cap 100, field edits coalesced per field at 400 ms). Undo marks dirty and saves like any edit. History is cleared on page reload.
- The preview hears about changes only through `postMessage` with the editor's origin checked both ways. The iframe sends `atelier:select { blockId }` on click and `atelier:ready { stylesOk }` on load.
- Persisted UI preferences (preview width, sidebar width) live in `localStorage` under `atelier:prefs`.
- Menus: local form state, explicit save to the global.

## Background and long-running tasks

- Draft autosave: covered under state management. Retries 1 s, 2 s, then 4 s; after 3 failures the toolbar shows "Couldn't save" with a retry button. The working copy stays in memory.
- Scheduled publish (FR-PUB-07, Could): Payload's `schedulePublish`, enabled only when the host config has `jobs` with an autorun or cron. Otherwise the option is hidden.
- Revision pruning: Payload `maxPerDoc`. If M0 shows autosave rows counting against it, an `afterChange` hook deletes draft-only versions older than the latest autosave.
- Nothing else is long-running. Sitemap and JSON-LD build per request.

## Security

- **Input validation:** every client-typed URL (CTA URLs, menu URLs, canonical, `sameAs`, breadcrumb URLs) passes `safeUrl`. It allows `http`, `https`, `mailto`, `tel`, root-relative `/` and `#` anchors, and rejects everything else, including `javascript:`, `data:` and `vbscript:` even when disguised with mixed case, whitespace or entities. The rules port from Filament's `Url.php`. Validated on save and checked again at render.
- **Rich text:** rendered only through Lexical's React converters. No `dangerouslySetInnerHTML` anywhere except the raw HTML block (opt-in, access-limited) and the JSON-LD script.
- **JSON-LD:** serialised with `<`, `>` and `&` escaped to `<`, `>` and `&` so a page title can't close the script tag.
- **Preview tokens:** `base64url(json).base64url(HMAC-SHA256(secret, json))` where `json` holds the page id, the minting user's collection and id, and the expiry; compared with `crypto.timingSafeEqual`. Scoped to one page and read with the minting user's access, relations included, so a token never shows more than its maker can see, and deleting the user revokes it. The preview response sends `X-Robots-Tag: noindex` and `Cache-Control: private, no-store`.
- **postMessage:** the editor only accepts messages from the iframe's origin, and the preview script only from the admin origin (same origin in the one-app setup).
- **Access:** every collection and global checks Payload access, as does every endpoint (Permissions above). The publish check also runs in a hook, so it can't be bypassed through REST or GraphQL.
- **Secrets:** only Payload's own `PAYLOAD_SECRET`. The plugin adds none.
- **OWASP items that apply:** stored XSS (URL checks, no raw HTML by default), broken access control (hooks plus access functions), open redirect (redirects only point at page ids, never at client-typed URLs).

## Logging and observability

- Server errors go through `payload.logger` with the prefix `[atelier]`: render errors in a block (with block slug and page id), failed sitemap sources, redirect-hook failures.
- A block component that throws is caught by an error boundary per section: on the public page it renders nothing and logs; in the preview it renders an error box with the message (FR-BLOCK-07).
- Never logged: preview tokens, form submission contents, user emails.
- No telemetry. The plugin sends nothing anywhere.

## Testing strategy

- **Unit (Vitest):** `safeUrl` with a table of hostile inputs; token sign and verify, including expiry and tampering; graph builder (merge by `@id`, pruning, escaping) against fixtures ported from Filament's tests; path computation; tree operations (insert at index, move, duplicate with new ids); undo history coalescing; locale collapse with fallback; token resolution.
- **Integration (Vitest plus Payload Local API, run on every adapter):** per-locale slug uniqueness; localized fields inside non-localized blocks; draft save doesn't change the published doc; publish and unpublish; `access.publish` enforcement through REST; redirect written on slug change, both old URLs to the current one, 404 when the target is unpublished; sitemap contents with noindex per locale; version pruning; form-builder present and absent, in both plugin orders.
- **Example host (`examples/website/`):** the website template with the plugin installed from the `pnpm pack` tarball. `pnpm atelier` rebuilds and reinstalls it; `pnpm build` and `pnpm test:e2e` there must pass at the end of every milestone, with Atelier's own specs added as features land.
- **End to end (Playwright against `dev/`):** install smoke test on a fresh `create-payload-app` project in CI (FR-INSTALL-01); editor flows covering add anywhere, drag, keyboard move, duplicate, hide, delete then undo, and ten-step undo and redo; locale switch and RTL; preview updates within 1 s (timed, NFR-01); click-to-select; preview link in a fresh context; publish; menu items dragged, nested and promoted back out.
- **Accessibility:** `@axe-core/playwright` on the editor in both admin languages and on a fixture page with every bundled block (NFR-06). Zero serious or critical violations.
- **Performance:** Lighthouse CI (mobile) on the fixture page in a production build (NFR-02). A seed script for NFR-04 (1,000 pages × 40 sections × 3 locales) with timings for list load, editor open and sitemap.
- **Test data:** a `dev/seed.ts` that creates Home, About and a draft Contact in English and Arabic, plus one service page type with two services, matching Filament's demo seeder.
- **How to run:** `pnpm test` (unit), `pnpm test:int` (needs Docker for Postgres; SQLite and Mongo run in-process), `pnpm test:e2e`, `pnpm test:a11y`.

## Environment and configuration

The plugin reads no environment variables of its own. Everything is plugin options in `payload.config.ts`.

- `PAYLOAD_SECRET` : the host's, used to sign preview tokens. Required by Payload already.
- `NEXT_PUBLIC_SERVER_URL` or Payload `serverURL` : the site origin for absolute URLs everywhere (canonical, hreflang, sitemap, JSON-LD). Required; the plugin logs a warning at startup when it's missing.
- Dev and CI only: `DATABASE_URI` (Postgres or Mongo for the test matrix), `PAYLOAD_SECRET` for `dev/`.

No secrets in the repo; `dev/.env.example` lists the dev variables with placeholder values.

## Migrations and seed data

- **Schema versioning:** on Postgres and SQLite the host runs `payload migrate:create` after installing or upgrading, then `payload migrate`. The plugin ships no migration files of its own (Payload generates them from the config). Every release that changes plugin fields gets an "Upgrading" note in `CHANGELOG.md`. On Mongo nothing is needed.
- **Field renames** across plugin versions ship with a documented one-off migration script in the release notes. No automatic data rewrites.
- **Seed:** `dev/seed.ts` for development and tests, as above. Not shipped in the package.
- **Importing existing data:** out of scope (Stage 3). A site moving from Payload's website template keeps its own `pages` collection alongside.

---

### Open questions

None.

### Assumptions confirmed

1. **IDs, timestamps and tenancy : RESOLVED.** Adapter-default IDs, Payload timestamps, no tenancy. Decided by Stage 4 (Payload collections only).
2. **API style : RESOLVED.** A typed TypeScript API plus three custom endpoints; everything else through Payload's own REST and Local API, with Payload's error format.
3. **Long-running work : RESOLVED.** None besides autosave retries and the optional scheduled publish.
4. **Home page : RESOLVED.** An `isHome` checkbox, at most one page, rendering at `/` and `/{locale}`.
5. **Menus save model : RESOLVED.** Explicit save, no draft state, live on save.
6. **Field key spelling : RESOLVED.** camelCase per Payload convention; same concepts as Filament, new spelling.
