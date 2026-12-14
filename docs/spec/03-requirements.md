# Functional requirements

Status: signed off 2026-12-13

> Changes: 2026-12-14, Safi's request for per-device style settings, modelled on Elementor: new FR-RESP-01 to FR-RESP-05. Style settings cascade from desktop to tablet to mobile; text and images stay the same on every device. Filament Atelier has preview widths only, so this is designed fresh. Built after SEO and AIO.
> Changes: 2026-12-14, Safi's AIO request: new FR-AIO-01 to FR-AIO-04 (llms.txt, AI crawler controls, AI summary, Markdown copy), and FR-SEO-01's settings screen becomes two tabs, Content and SEO & AIO. SEO, structured data and AIO move ahead of the remaining editor work in the build order.
> Changes: 2026-12-14, FR-EDIT-09: a block may provide an optional thumbnail image, which the picker shows with its icon and label. Safi's request after seeing the picker.
> Changes: 2026-12-13, FR-BLOCK-05 example key changed from `spacing` to `padding`, matching Filament's shared-control key (Stage 1, assumption 9).
> Changes: 2026-12-13, FR-INSTALL-01's check adds one step and narrows the CSS import. The blank template ships `app/(frontend)/page.tsx`, which Next refuses beside the optional catch-all `[[...path]]` (both match `/`), so the install deletes it. The blank template also has no Tailwind, so the `tailwind.css` import applies only to sites on Tailwind 4. Found while writing the M1 smoke test; Safi chose documenting both steps over shipping precompiled CSS.
> Changes: 2026-12-13, FR-INSTALL-03: each route file imports the host's config and passes it to the plugin (two or three lines), instead of a one-line re-export. Next doesn't apply the host's `@payload-config` tsconfig path inside `node_modules`, so a re-export can't find the config (tested in M1). This is how Payload's own admin route files work.
> Changes: 2026-12-13, FR-INSTALL-01 and FR-INSTALL-03 amended from one route file to three (page, sitemap, robots), because Next.js serves `sitemap.xml` and `robots.txt` from route handlers, not from a page (Stage 4, open question 1). FR-INSTALL-01 also counts the one-line `tailwind.css` import from Stage 4.
> Changes: 2026-12-13, npm package renamed from unscoped `payload-atelier` to `@binafold/payload-atelier`. Safi created the Binafold npm org (binafold.com) as the plugin's developer agency. The GitHub repo stays at `Abdulkader-Safi/payload-atelier`.

Requirements say what the product must do, not how. Tech choices are in Stage 4. Each traces to the product (Stage 1) and the journey or core loop (Stage 2). "Karim" is the developer persona and "Lina" the client editor, as in Stage 2.

Parity baseline: Filament Atelier 1.2.0 (local copy at `Projects/atelier`). Where a requirement exists only because Filament had it, the behaviour matches Filament unless the line says otherwise.

## Core features (MVP)

Areas are ordered by Karim's journey (install, define, render) and then Lina's (edit, publish, rank).

### Install and configure

- **FR-INSTALL-01 [Must]** Karim installs the plugin from npm as `@binafold/payload-atelier` and enables it by adding one plugin call to `plugins` in `payload.config.ts`.
  *Acceptance:* on a fresh `create-payload-app` project (blank template), `pnpm add @binafold/payload-atelier`, the plugin call, the three route files from FR-INSTALL-03 and deleting the template's `app/(frontend)/page.tsx` give a working Pages entry in the admin and a published page at its URL, with no other edits. On a site that uses Tailwind 4, one CSS import styles the bundled blocks; the blank template has no Tailwind, so its blocks render unstyled.
- **FR-INSTALL-02 [Must]** The plugin works with every Payload database adapter (Postgres, SQLite, MongoDB) without adapter-specific code from Karim.
  *Acceptance:* the end-to-end suite passes on each adapter. All of them, every release.
- **FR-INSTALL-03 [Must]** Karim adds the public routes by creating three route files in the frontend (the catch-all page, `sitemap.xml` and `robots.txt`), each importing the site's Payload config and passing it to what the plugin provides.
  *Acceptance:* with the three files in place, `/`, `/{slug}` and `/{locale}/{slug}` render Atelier pages, and both `/sitemap.xml` and `/robots.txt` respond. The host app's other routes still take priority.
- **FR-INSTALL-04 [Must]** All plugin options are typed, so Karim gets autocomplete and type errors for blocks, page types, layouts, tokens, menu locations, sitemap sources and access overrides.
  *Acceptance:* `tsc` fails on an unknown option. It also fails on a wrong type.
- **FR-INSTALL-05 [Must]** Disabling the plugin (`enabled: false`) keeps its collections and fields in the schema, so data and migrations survive, while removing its admin views and public routes.
  *Acceptance:* toggling `enabled` off and on loses no page data and generates no new migration.
- **FR-INSTALL-06 [Should]** The README install section takes a developer from nothing to a first published page in under 10 minutes on a fresh project.
  *Acceptance:* timed. The tester has never seen the plugin.

### Blocks: the definition API

- **FR-BLOCK-01 [Must]** Karim defines a block type as one definition (key, label, icon, category, fields) and one React component, registered through the plugin's `blocks` option. Adding a block never means editing plugin code.
  *Acceptance:* a new block written in the host app appears in the editor's section picker with a working settings form after a dev server reload.
- **FR-BLOCK-02 [Must]** A block's settings form is built from standard Payload field configs, so any Payload field type (text, rich text, select, upload, relationship, array, group, all of them) works in a block.
  *Acceptance:* a test block using each of those field types renders a working form in the editor and saves correctly.
- **FR-BLOCK-03 [Must]** A block declares which of its fields are translated per locale; the rest are shared across locales. Arrays can be translated as a whole list.
  *Acceptance:* changing a shared field in Arabic changes it in English; changing a translated field changes only the current locale.
- **FR-BLOCK-04 [Must]** A block can declare default values used when it is added to a page.
  *Acceptance:* defaults show in the form and the preview.
- **FR-BLOCK-05 [Must]** A block can opt into shared section controls (background, vertical spacing) through a `supports` list, and gets those fields in its settings and the matching styles on its root element without writing them itself.
  *Acceptance:* a block declaring `supports: ['background', 'padding']` shows both controls, and changing them changes the rendered section.
- **FR-BLOCK-06 [Must]** The block component receives its fields already collapsed to the current locale, with translation fallback and token references resolved, plus the block id, the locale, an `editing` flag and its rendered children.
  *Acceptance:* a component reading a translated field gets a plain string, and gets the default-locale value when the current locale is empty.
- **FR-BLOCK-07 [Must]** A block type the registry doesn't know (removed from config, renamed) renders nothing on the public page and a visible warning in the editor, without throwing.
  *Acceptance:* removing a block from config leaves pages using it rendering, minus that section, with a warning row in the editor.
- **FR-BLOCK-08 [Must]** A block can contribute JSON-LD nodes built from its own fields (see FR-SCHEMA-04).
  *Acceptance:* the bundled FAQ block adds an `FAQPage` node with no extra setup.
- **FR-BLOCK-09 [Must]** The editor labels each section by a field the block names as its label (usually its heading), falling back to the block's label.
  *Acceptance:* a hero with heading "We build for the Gulf" shows that text in the section list, not "Hero" or "Block 4".
- **FR-BLOCK-10 [Should]** A block can render child blocks (nesting), with the allowed child types declared on the parent.
  *Acceptance:* a test "columns" block holds two child blocks, and both render and edit.

### Responsive style settings

- **FR-RESP-01 [Must]** Style settings can hold one value per device. A desktop value applies on every device, a tablet value overrides it on tablets and phones, and a mobile value overrides both on phones. Values come from the same fixed scales as today (no free sizes). The shared section controls (vertical spacing, background) are responsive.
  *Acceptance:* a section with large spacing on desktop and small on mobile renders the large value at 1280 px and the small one at 390 px; a tablet value with no mobile value applies at 820 px and at 390 px.
- **FR-RESP-02 [Must]** Breakpoints come from plugin options, defaulting to tablet up to 1024 px and mobile up to 767 px. Responsive values render as CSS media queries scoped to each section, so public pages still ship no plugin JavaScript, and the preview shows each device's values at the matching width.
  *Acceptance:* the public page's HTML carries no plugin script, and resizing the browser across 1024 px and 767 px switches the spacing.
- **FR-RESP-03 [Must]** In the editor, responsive fields follow the toolbar's width switcher: on Desktop they edit the desktop value, on Tablet the tablet value, on Mobile the mobile value. Each shows which device it is editing, shows the inherited value when there's no value of its own, marks values set on this device, and has a reset that removes this device's value.
  *Acceptance:* switching to Mobile and changing spacing changes only the mobile value; Desktop and Tablet keep theirs. Reset on Mobile brings back the inherited value in the preview.
- **FR-RESP-04 [Must]** Each section can be hidden per device (desktop, tablet, mobile), separately from the existing Hide action that hides it everywhere. The preview dims it at that width instead of removing it.
  *Acceptance:* a section hidden on mobile shows at 1280 px and 820 px and is absent at 390 px on the public page; the section list marks it.
- **FR-RESP-05 [Must]** A block author marks a block's own select fields responsive with one helper, and the component reads the per-device values through CSS custom properties without writing media queries. The bundled blocks use it for their style fields (alignment, text size, columns per row, image height).
  *Acceptance:* a hero aligned centre on desktop and left on mobile renders centred at 1280 px and left-aligned at 390 px.

### Blocks: the bundled library

- **FR-LIB-01 [Must]** The plugin ships 14 ready blocks, exported as `defaultBlocks`: hero, features, logo wall, testimonials, CTA, FAQ, rich text, image, gallery, collection, header, footer, contact form, raw HTML. Keys and field names match Filament Atelier where Payload allows.
  *Acceptance:* each block can be added, edited in both locales and published. Each renders responsive markup. Each is correct in RTL.
- **FR-LIB-02 [Must]** Bundled block components are styled with Tailwind utility classes and design token variables, and Karim can override any bundled block's component without forking the plugin.
  *Acceptance:* passing a replacement component for `hero` renders the replacement everywhere, and the stored data still loads.
- **FR-LIB-03 [Must]** The collection block lists published pages of one page type, rendered through that page type's own card component, with a limit and an order.
  *Acceptance:* a collection block set to "services, 6, newest first" lists six published services as cards; unpublished ones don't appear.
- **FR-LIB-04 [Must]** The contact form block renders a form built with the official `@payloadcms/plugin-form-builder`. Submissions, confirmation emails and the submissions list come from that plugin. The block appears in the picker only when that plugin is installed.
  *Acceptance:* with form-builder installed, a form picked in the block submits, and the submission shows in Payload's form submissions list. Without form-builder, the block is absent and nothing errors.
- **FR-LIB-05 [Must]** The raw HTML block is off by default. Karim turns it on in plugin options, and can limit it to users matching an access function.
  *Acceptance:* with the option off, the block is absent from the picker; with it on and limited to admins, Lina's account can't add or edit it.
- **FR-LIB-06 [Must]** The header and footer blocks render the menus from FR-MENU and the site name and logo from site details.
  *Acceptance:* changing a menu item or the logo updates every page using the header, with no page publish.
- **FR-LIB-07 [Must]** Bundled image fields require alt text, per locale when the image block is translated.
  *Acceptance:* saving an image block with an empty alt in the default locale shows a validation error.

### Page types

- **FR-TYPE-01 [Must]** Karim defines a page type (for example services) as one definition: key, labels, custom fields, a URL prefix, starter sections, the blocks its picker offers, a card component, and a schema.org type.
  *Acceptance:* registering a `service` page type adds a Services entry to the admin sidebar with its own list.
- **FR-TYPE-02 [Must]** All page types share one pages collection and the same editor. The plain Pages list shows only untyped pages.
  *Acceptance:* a service doesn't appear under Pages; it appears under Services and opens in the same editor.
- **FR-TYPE-03 [Must]** A page type's custom fields are any Payload fields, translated or shared, and the block components and card component can read them.
  *Acceptance:* a service's `price` field shows on its settings screen and its card.
- **FR-TYPE-04 [Must]** A new page of a type starts with that type's starter sections.
  *Acceptance:* creating a service opens the editor with the declared starter blocks in place.
- **FR-TYPE-05 [Must]** A page of a type lives under its prefix (`/services/{slug}`). The prefix root (`/services`) renders a generated index of that type, unless the client built a page at that slug, which wins.
  *Acceptance:* `/services` lists services; after creating a page with slug `services`, that page renders instead.
- **FR-TYPE-06 [Must]** A page type can restrict which blocks its picker offers.
  *Acceptance:* a type allowing only hero, rich text and FAQ shows only those three in its picker.

### Layouts

- **FR-LAYOUT-01 [Must]** Karim registers one or more layouts (a shell around the blocks: navbar and footer, docs sidebar, bare) as React components, and sets a default.
  *Acceptance:* both layouts render.
- **FR-LAYOUT-02 [Must]** Lina picks a layout per page from a dropdown in page settings. The dropdown hides when only one layout exists. The choice is per page, shared by all locales.
  *Acceptance:* switching a page's layout changes the shell in the preview and, after publish, on the public page.
- **FR-LAYOUT-03 [Must]** A page naming a layout that no longer exists renders with the default layout instead of erroring.
  *Acceptance:* remove a layout from config. Its pages still render, now with the default.

### Design tokens

- **FR-TOKEN-01 [Must]** The plugin ships default design tokens (colours, fonts, spacing, content widths), and Karim overrides any single token in plugin options without restating the group.
  *Acceptance:* set only `color.primary`. Primary changes everywhere. Nothing else moves.
- **FR-TOKEN-02 [Must]** Tokens reach the public page and the editor preview as CSS custom properties from the same place, so the two can't drift.
  *Acceptance:* changing a token value changes both the preview and the public page, with no other edit.
- **FR-TOKEN-03 [Must]** A block field can store a token reference (for example a background choice of `color.primary`) instead of a literal value, and it renders as the token's variable.
  *Acceptance:* changing the token's value recolours every section that references it.
- **FR-TOKEN-04 [Must]** The RTL font stack applies to any locale whose direction is RTL, keyed on `dir`, not on a locale code.
  *Acceptance:* adding a Hebrew locale marked RTL gets the RTL font stack with no token change.

### The editor

- **FR-EDIT-01 [Must]** Lina opens a full-screen editor from a page's admin screen. It runs inside the Payload admin (same login, same theme in light or dark mode), without the admin's nav chrome.
  *Acceptance:* the Edit page button opens the editor at its own admin URL, and the browser back button returns to the page.
- **FR-EDIT-02 [Must]** The editor has one sidebar that lists sections, and a live preview beside it. Selecting a section swaps the sidebar to that section's settings form, with a back control.
  *Acceptance:* clicking a section row shows its fields; Back returns to the list with the same row focused.
- **FR-EDIT-03 [Must]** The preview renders the real page: the site's own layout, block components and stylesheet, from the draft data.
  *Acceptance:* a style change in the site's CSS shows in the preview after a reload, with no plugin change.
- **FR-EDIT-04 [Must]** The preview updates while Lina types, within 1 second of them pausing, without saving manually and without reloading the editor.
  *Acceptance:* typing in a hero heading updates the preview within 1 s of the last keystroke (see NFR-01).
- **FR-EDIT-05 [Must]** A preview update keeps the scroll position and doesn't flash unstyled content.
  *Acceptance:* scrolled to the footer, editing the footer keeps the footer in view.
- **FR-EDIT-06 [Must]** Lina switches the preview between fixed device widths (desktop, 820 px tablet, 390 px mobile), which Karim can change in options.
  *Acceptance:* mobile is 390 px. Always.
- **FR-EDIT-07 [Must]** Lina switches the editing locale from the toolbar. The preview and the translated fields follow it. The switcher hides when the site has one locale.
  *Acceptance:* switching to Arabic shows Arabic values in the form and a right-to-left preview.
- **FR-EDIT-08 [Must]** Clicking a section in the preview selects it in the sidebar.
  *Acceptance:* click the FAQ, get its settings.
- **FR-EDIT-09 [Must]** Lina adds a section from a picker that lists the allowed blocks grouped by category, with icons and labels, plus a thumbnail image for each block that provides one.
  *Acceptance:* the picker shows each category once, with its blocks under it.
- **FR-EDIT-10 [Must]** Lina inserts a new section at any position: above or below any existing section, as well as at the end.
  *Acceptance:* "add below" on section 2 makes the new section third.
- **FR-EDIT-11 [Must]** Lina reorders sections by drag and drop, and by move up and move down buttons that work from the keyboard.
  *Acceptance:* both work.
- **FR-EDIT-12 [Must]** Lina duplicates a section, which lands directly below the original with a new id.
  *Acceptance:* editing the copy leaves the original alone.
- **FR-EDIT-13 [Must]** Lina hides a section. Hidden sections stay in the editor (shown dimmed in the preview) and are absent from the public page.
  *Acceptance:* a hidden section is missing from the published page's HTML.
- **FR-EDIT-14 [Must]** Lina deletes a section after a confirmation. Undo brings it back.
  *Acceptance:* delete asks first; Ctrl/Cmd+Z right after restores it in place.
- **FR-EDIT-15 [Must]** Undo and redo cover every change made in the editor session (field edits, add, delete, move, duplicate, hide), from toolbar buttons and Ctrl/Cmd+Z and Shift+Ctrl/Cmd+Z.
  *Acceptance:* ten mixed changes undone one by one return the page to its opening state, and redo replays them.
- **FR-EDIT-16 [Must]** Every change autosaves the draft about 2 seconds after the last edit. The toolbar shows the save state (saving, saved, failed).
  *Acceptance:* closing the tab 3 seconds after an edit and reopening shows the edit.
- **FR-EDIT-17 [Must]** The toolbar shows the page status (draft, published, published with unpublished changes) and a Publish button.
  *Acceptance:* editing a published page changes the badge to "unpublished changes" until Publish.
- **FR-EDIT-18 [Must]** Below 1024 px viewport width, the editor shows a "use a larger screen" message with a link to page settings.
  *Acceptance:* at 900 px the message shows and the settings link works.
- **FR-EDIT-19 [Must]** Keyboard shortcuts: undo, redo, save now, and Escape to return from settings to the list. A shortcuts list is available from the toolbar.
  *Acceptance:* each works. Each is listed.
- **FR-EDIT-20 [Should]** The editor offers a shareable preview link from the toolbar (see FR-PUB-05).
  *Acceptance:* it opens in a private window.

### Multi-language

- **FR-I18N-01 [Must]** The plugin uses the site's Payload localization config: its locales, default locale and each locale's RTL flag. One locale, or none, works.
  *Acceptance:* a site with no localization config gets single-language pages with no locale switcher and no locale prefixes.
- **FR-I18N-02 [Must]** All locales share one section order and structure per page. Translated values live inside the same sections.
  *Acceptance:* reorder in English, and Arabic follows.
- **FR-I18N-03 [Must]** The default locale lives at `/{slug}`; other locales at `/{locale}/{slug}`. Each locale has its own slug.
  *Acceptance:* the About page answers at `/about` and `/ar/من-نحن`.
- **FR-I18N-04 [Must]** A missing translation falls back to the default locale's value on the public page and in the preview.
  *Acceptance:* an untranslated Arabic heading shows the English one. Never an empty tag.
- **FR-I18N-05 [Must]** Every rendered page carries `lang` and `dir` for its locale.
  *Acceptance:* the Arabic page has `lang="ar" dir="rtl"` on its root element.

### Publishing and revisions

- **FR-PUB-01 [Must]** Editing never changes the live page. The public route serves only the last published version.
  *Acceptance:* edit, don't publish, reload the public page: old content.
- **FR-PUB-02 [Must]** Publish makes the current draft live. Unpublish takes the page offline (public 404) without deleting it.
  *Acceptance:* both work from the toolbar. Both work from page settings.
- **FR-PUB-03 [Must]** A page that has never been published returns 404 publicly.
  *Acceptance:* 404.
- **FR-PUB-04 [Must]** Every publish keeps a revision. Lina browses revisions, compares two, and restores one into the draft, from a revisions screen linked from the editor. Revisions are pruned to a configurable count (default 20 published versions).
  *Acceptance:* restoring last week's revision puts its content in the draft, and the live page changes only after Publish.
- **FR-PUB-05 [Must]** A signed, expiring preview link shows the current draft to anyone holding it, without a login. Expiry defaults to 24 hours and is configurable.
  *Acceptance:* the link works in a private window; it returns 404 after expiry or when tampered with.
- **FR-PUB-06 [Must]** Publish and unpublish respect `access.publish`, which defaults to the `update` rule.
  *Acceptance:* with `access.publish` limited to admins, Lina's Publish button is disabled with a tooltip.
- **FR-PUB-07 [Could]** Lina schedules a publish for a future date and time.
  *Acceptance:* a page scheduled for 10:00 goes live by 10:05.

### Page settings and SEO

- **FR-SEO-01 [Must]** Each page has a settings screen with two tabs. Content holds the title, slug, layout and page type fields. SEO & AIO holds, per locale: meta title, meta description, social share image, canonical URL, a noindex toggle, an exclude-from-sitemap toggle, the AI summary and the AI opt-out (FR-AIO), plus the structured data fields.
  *Acceptance:* each field saves per locale and shows on that locale's public page.
- **FR-SEO-02 [Must]** Every public page renders title, meta description, canonical, Open Graph and Twitter tags, and `hreflang` links to every published locale plus `x-default`.
  *Acceptance:* the head of a bilingual page contains all of these, with absolute URLs.
- **FR-SEO-03 [Must]** Meta title falls back to the page title, and the share image to a site default from site details.
  *Acceptance:* no meta title, so `<title>` uses the page title.
- **FR-SEO-04 [Must]** Noindex adds `robots: noindex` and removes the page from the sitemap, per locale.
  *Acceptance:* noindex on Arabic only leaves English in the sitemap.
- **FR-SEO-05 [Must]** Slugs are unique per locale, and slug fields explain themselves to a non-technical user (a help text and a URL preview).
  *Acceptance:* saving a duplicate slug in the same locale shows a validation error naming the clashing page.

### Sitemap and redirects

- **FR-SITE-01 [Must]** `/sitemap.xml` lists every published, indexable page in every locale, with alternates and `lastmod`, generated per request.
  *Acceptance:* publish, and it's in the sitemap. No cache to clear.
- **FR-SITE-02 [Must]** Karim adds URLs the plugin doesn't own (blog posts, product routes) through sitemap source functions in options. Sources run when the sitemap is requested. URLs are deduplicated.
  *Acceptance:* a source returning blog post URLs puts them in the sitemap.
- **FR-SITE-03 [Must]** `/robots.txt` points at the sitemap and disallows the admin and preview routes, unless the site serves its own `robots.txt`.
  *Acceptance:* the default output contains the sitemap URL and `Disallow: /admin`.
- **FR-SITE-04 [Must]** Changing a published page's slug writes a 301 from the old URL to the page. A page renamed twice sends both old URLs to its current URL, with no chain.
  *Acceptance:* after two renames, both old URLs 301 to the current one in a single hop.
- **FR-SITE-05 [Must]** A redirect to an unpublished page returns 404 instead of redirecting.
  *Acceptance:* unpublish the target; old URLs 404.
- **FR-SITE-06 [Should]** The sitemap renders as a readable table when opened in a browser.
  *Acceptance:* opening `/sitemap.xml` in Chrome shows a styled table.

### Structured data

- **FR-SCHEMA-01 [Must]** A Site details screen holds the organisation: name, logo, social profiles, address, opening hours, contact points, and an optional LocalBusiness subtype.
  *Acceptance:* each field reaches the graph.
- **FR-SCHEMA-02 [Must]** Every public page emits one JSON-LD graph: Organization (or the subtype), WebSite, WebPage, a BreadcrumbList from the slug path, and the page's structured data type, linked by `@id`.
  *Acceptance:* Google's Rich Results Test parses a service page's graph with no errors.
- **FR-SCHEMA-03 [Must]** Page settings offer a structured data type from ten: standard, about, contact, listing, article, service, product, event, person, job vacancy. Picking one reveals only the fields it needs, and reuses page data (title, dates) instead of asking twice.
  *Acceptance:* picking "service" reveals service fields and emits a `Service` node linked through `mainEntity`.
- **FR-SCHEMA-04 [Must]** Blocks can contribute nodes; nodes sharing an `@id` merge, so two FAQ blocks make one `FAQPage`.
  *Acceptance:* a page with two FAQ blocks emits one `FAQPage` with all questions.
- **FR-SCHEMA-05 [Must]** FAQ entries and breadcrumbs can be typed per locale on page settings. Typed entries win over block-derived ones.
  *Acceptance:* a question typed and also block-derived is listed once.
- **FR-SCHEMA-06 [Must]** Karim's own routes (a blog post page) can emit the same graph with their own nodes added, through an exported helper or component.
  *Acceptance:* a blog route using the helper emits Organization and WebSite plus its Article node, with the publisher pointing at the shared Organization `@id`.

### AI search (AIO)

- **FR-AIO-01 [Must]** `/llms.txt` lists the site's published, indexable pages for AI tools: the site name and description, then per locale each page's title, absolute URL and AI summary. Generated per request, like the sitemap.
  *Acceptance:* publish a page with a summary and it appears in `/llms.txt` with its link and summary; a draft, a noindex page and an opted-out page don't.
- **FR-AIO-02 [Must]** Site details hold an AI crawler setting: allow all, or block a chosen list of AI crawlers (training and AI-search bots by their published user agents). Blocking adds a `Disallow: /` group per chosen user agent to `/robots.txt`. A page can also opt out of AI use, which removes it from `/llms.txt` and its Markdown copy.
  *Acceptance:* blocking GPTBot adds `User-agent: GPTBot` with `Disallow: /` to robots.txt; an opted-out page is missing from llms.txt.
- **FR-AIO-03 [Must]** Each page has a short AI summary per locale. It's used in `/llms.txt`, as the WebPage `description` in the JSON-LD graph, and as the meta description when that's empty.
  *Acceptance:* with no meta description, the page's `<meta name="description">` holds the summary, and the graph's WebPage node carries it.
- **FR-AIO-04 [Should]** Each published page is also served as Markdown at `/md/{path}` (and `/md/{locale}/{path}`), built from the same block data, and linked from the page with `<link rel="alternate" type="text/markdown">`. Blocks can provide their own Markdown; others fall back to their text fields.
  *Acceptance:* `/md/about` returns the published About page as Markdown with its headings and text; a draft or opted-out page gives 404.

### Menus

- **FR-MENU-01 [Must]** Karim declares named menu locations (for example `main`, `footer`) in options, each with a maximum nesting depth (default 1 level of children).
  *Acceptance:* both show on the Menus screen.
- **FR-MENU-02 [Must]** Lina edits each location's items from a Menus screen: add, edit, drag to reorder, nest one level, promote back out, hide without deleting, delete with confirmation.
  *Acceptance:* each action shows on the public site straight away, because menus have no publish step and the public header reads the saved menu on every request.
- **FR-MENU-03 [Must]** A menu item links to an Atelier page (following its slug per locale) or to a custom URL, with a per-locale label and an open-in-new-tab option.
  *Acceptance:* renaming a linked page's slug updates the menu link with no menu edit.
- **FR-MENU-04 [Must]** Menu data is available to any component through an exported function that returns a location's tree for a locale, with hidden items removed.
  *Acceptance:* a custom header renders `main`.
- **FR-MENU-05 [Must]** Unsafe URLs (`javascript:` and similar) are rejected on save and never rendered.
  *Acceptance:* saving `javascript:alert(1)` as a URL fails validation.

### Editor UI language

- **FR-ADMIN-01 [Must]** The editor and every screen the plugin adds are translated into English and Arabic, following Payload's admin language. In Arabic the editor runs right to left.
  *Acceptance:* switching the admin language to Arabic shows the editor in Arabic and mirrored.
- **FR-ADMIN-02 [Must]** A string missing from a translation falls back to English. Translations live in one file per language that contributors can add to.
  *Acceptance:* delete a key from the Arabic file. The English string shows.

### Public rendering

- **FR-RENDER-01 [Must]** Public pages are server-rendered: full content is in the initial HTML with JavaScript disabled, in every locale.
  *Acceptance:* `curl` of a published page contains every visible section's text.
- **FR-RENDER-02 [Must]** The plugin adds no client JavaScript to public pages. Any client JS comes from blocks that opt into it.
  *Acceptance:* a page of bundled static blocks (hero, features, CTA) ships no JS from the plugin.
- **FR-RENDER-03 [Must]** The plugin exports the pieces Karim needs to render outside the catch-all route: the page renderer, the head metadata generator, the tokens style tag and the JSON-LD component.
  *Acceptance:* a custom route renders an Atelier page using only exported pieces.
- **FR-RENDER-04 [Must]** The plugin exports a function that looks up a published page by path and locale, for Karim's own code.
  *Acceptance:* calling it with `/ar/services/x` returns that page's published data.

## Standard states

- **Undo and redo:** FR-EDIT-15.
- **Empty states:** a page with no sections shows "Add your first section" in the editor and an empty layout publicly; an empty collection block shows a placeholder only in the editor (via the `editing` flag); an empty revisions list says so. Covered by FR-EDIT-09 and FR-BLOCK-06.
- **Loading and progress:** the preview shows a subtle loading bar during refresh; the save state indicator in FR-EDIT-16.
- **Error states and messages:** autosave failure shows "Couldn't save, retrying" and keeps the change locally until it succeeds (FR-EDIT-16); a block component that throws renders an error box in the editor and nothing publicly, without taking down the page (FR-BLOCK-07 extends to render errors); validation errors show on the field.
- **Confirm before destructive actions:** deleting a section (FR-EDIT-14), deleting a menu item (FR-MENU-02), unpublishing, restoring a revision over a draft with unpublished changes. Deleting a page uses Payload's own confirmation.
- **Autosave or save-and-reopen:** FR-EDIT-16.
- **Search and filter:** the Pages and page-type lists use Payload's native list search and filters; the section picker has a search box when more than 12 blocks are allowed. Covered by FR-EDIT-09.
- **Keyboard shortcuts:** FR-EDIT-19.
- **Settings that persist:** the editor remembers the last preview width and the sidebar width per user, in browser storage.
- **First run and onboarding:** the empty-page prompt above; the README is the developer onboarding (FR-INSTALL-06). No guided tour: out of scope, the editor is small enough without one.
- **Offline or bad connection:** autosave retries with backoff and warns after 3 failures; edits are not lost while the tab stays open. Full offline editing is out of scope.
- **Permissions per role:** Payload access control, FR-PUB-06 and FR-LIB-05.
- **Notifications:** out of scope. Payload has no notification system and publishing is a deliberate act by the person doing it.
- **Import and export:** out of scope for v1. Payload's own API can export pages as JSON. Copying sections between pages is v2.
- **Delete and restore:** pages use Payload's trash if the site enables it on the collection; sections use undo; published content uses revisions (FR-PUB-04).
- **Audit log:** revisions record who published and when (FR-PUB-04). A full audit log is out of scope.
- **Multi-language and RTL:** FR-I18N-01 to 05, FR-ADMIN-01.
- **Accessibility:** NFR-06.
- **Mobile layout:** the public blocks are responsive (FR-LIB-01); the editor needs 1024 px (FR-EDIT-18).
- **Rate limits and quotas:** preview refresh requests are debounced (one in flight at a time); preview links are signed. No other quotas apply to a self-hosted plugin.

## Account and auth

No accounts of its own. The plugin uses the site's Payload users collection and login. Every plugin action checks Payload access functions (Stage 2, roles table). Preview links are the one unauthenticated path, and they need a signed, expiring token tied to one page (FR-PUB-05).

## Data the product handles

- Page: one record per page, typed or untyped. Title, page type, layout, the section tree (shared structure with per-locale values), page-type custom fields, per-locale slug and SEO fields, structured data fields, status. Lives in the site's database through a Payload collection. Owned by the site. Kept until deleted.
- Page revision: a snapshot of a page at each publish, plus the in-progress draft. Pruned to the configured count (default 20 published).
- Redirect: an old path and locale pointing at a page. Written on slug change. Kept until deleted by an admin.
- Site details: one record with the organisation data for JSON-LD and the default share image. Translated where text (name, address).
- Menu: one tree per declared location, with per-locale labels.
- Preview token: not stored. A signed value carrying page id and expiry, verified with the site's Payload secret.
- Media: not owned. Image fields reference the site's existing upload collection (default `media`).
- Form submissions: not owned. Stored by `@payloadcms/plugin-form-builder`.

No personal data beyond the Payload user who published a revision, and form submissions handled by form-builder.

## Integrations

- Payload CMS 3 (host): collections, globals, admin custom views, access control, localization, plus versions with drafts. In-process, no network.
- Next.js (host frontend): the catch-all route, metadata API, server components. In-process.
- `@payloadcms/plugin-form-builder` (optional): the contact form block reads forms and posts submissions through it. Detected at config time.
- The site's upload collection: read through upload fields. Storage adapters (S3, Vercel Blob and others) work because they sit behind that collection.

No external services, APIs or keys.

## Non-functional requirements

- **NFR-01 Performance (editor):** the preview updates within 1 s of the user pausing typing, for a 12-section page, on a 2021 M1 MacBook (16 GB) running `next dev` with SQLite. Server render of that page for the preview under 300 ms in a production build.
- **NFR-02 Performance (public):** a published page built from bundled blocks scores green Core Web Vitals in Lighthouse mobile (LCP at most 2.5 s, CLS at most 0.1, TBT under 200 ms) on a production build. The plugin adds 0 KB of client JS to public pages (FR-RENDER-02).
- **NFR-03 Security:** no stored HTML from rich text is rendered unescaped except through Payload's own rich text converters; the raw HTML block is opt-in (FR-LIB-05); every URL a client can type goes through one safe-URL check before it reaches an `href`; preview tokens are signed and expire; every plugin endpoint checks Payload access.
- **NFR-04 Scale:** 1,000 pages with 40 sections each across 3 locales without the admin list, the editor or the sitemap degrading past the NFR-01 and NFR-02 targets. Sitemap generation for 3,000 URLs under 2 s.
- **NFR-05 Compatibility:** the supported Payload 3.x range (floor set in Stage 4), Next.js 16, Node per Payload's minimum; every Payload database adapter (Postgres, SQLite, MongoDB); editor in current desktop Chrome or Safari, plus Firefox.
- **NFR-06 Accessibility and locale:** WCAG 2.2 AA for the editor and the markup of all 14 bundled blocks: keyboard path for every drag, focus moves on sidebar swap, labelled icon buttons, visible focus, colour contrast. Editor UI in English and Arabic, mirrored in Arabic.
- **NFR-07 Public API stability:** semantic versioning on a named public surface (plugin options, the definition shapes for blocks and page types, exported components and functions, plus collection and field names). Everything else is internal.
- **NFR-08 Install footprint:** no peer dependencies beyond Payload, Next.js and React already in the host; no build step for the consumer beyond their normal `next build`; no patching of host files other than the route file.
- **NFR-09 Licensing:** MIT, and every runtime dependency MIT-compatible.

## Out of scope for MVP

- Creating block types from the admin: v2 at the earliest. It is what keeps the client from breaking the design.
- Free styling (colour pickers, arbitrary spacing, layout grids): never. Competitors cover it. Per-device values (FR-RESP) pick from the same fixed scales.
- Different text or images per device: never. Responsive settings change style only.
- Editing text directly on the canvas: not planned. The preview is for judging, the sidebar for editing.
- Block patterns and synced blocks, plus copy and paste between pages: v2.
- Block transforms (turn a hero into a CTA): not planned.
- Multi-select and bulk actions on sections: v2.
- Per-locale section order: never in v1. One tree per page is the model.
- Multi-tenancy: not planned. Sites that need it can use Payload's multi-tenant plugin at their own risk.
- Headless frontends outside the Payload app: not supported (Stage 2, not the target).
- Animation: belongs to block authors, same as Filament.
- Guided onboarding tour, notifications, full audit log, offline editing: see standard states.
- Admin UI languages beyond English and Arabic: after v1, from contributors.
- Review schema from testimonials: Google ignores reviews a business publishes about itself, same reasoning as Filament.

---

### Open questions

None.

### Assumptions confirmed

1. **Menus : RESOLVED.** A full v1 feature, not behind an experimental flag.
2. **Contact form : RESOLVED.** Built on `@payloadcms/plugin-form-builder`; the block only appears when that plugin is installed.
3. **Media : RESOLVED.** The site's own upload collection, default slug `media`, configurable.
4. **Save model : RESOLVED.** Autosave the draft about 2 s after the last edit. Undo and redo cover the session. Publish is the only explicit action.
5. **Scheduled publishing : RESOLVED.** FR-PUB-07 stays Could, offered only on sites already running Payload jobs.
6. **Revisions screen : RESOLVED.** FR-PUB-04 links to Payload's native versions view; build only what it lacks.
7. **Nesting : RESOLVED.** FR-BLOCK-10 stays Should: API and renderer support it, no bundled block uses it.
8. **Reference hardware : RESOLVED.** A 2021 M1 MacBook with 16 GB for NFR-01.
