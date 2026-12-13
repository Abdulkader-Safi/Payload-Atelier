# Product

Project: Payload Atelier. npm package `@binafold/payload-atelier`, published by Binafold.

Status: signed off 2026-12-13

> Changes: 2026-12-13, npm package renamed from unscoped `payload-atelier` to `@binafold/payload-atelier`. Safi created the Binafold npm org (binafold.com) as the plugin's developer agency. The GitHub repo stays at `Abdulkader-Safi/payload-atelier`.

## Mission

Give Payload developers a page builder where the developer decides what can be built and the client decides what goes in it. The Laravel version, [Filament Atelier](https://github.com/Abdulkader-Safi/filament-atelier) (1.2.0, MIT, on client sites), proved the model. Payload Atelier brings the same model to Payload CMS 3 and Next.js, as a public open-source package.

Being open source and public shapes the downstream decisions:

- The install must work on a stock Payload project with no hand edits beyond registering the plugin and adding one route file. Every extra step is a GitHub issue.
- The public API (block definition, page type definition, plugin options, render components) is small and versioned. Anything not on that list can change.
- Docs are part of the product. A block author must be able to write a new block from the README alone.
- It is used on Safi's own projects first. It goes on client sites only once it has held up there.

## One-liner

A Payload CMS plugin that gives clients a full-screen page editor with a live preview of the real Next.js page, built from blocks the developer defines in code, with multi-language and SEO built in, RTL included.

## The problem

A Payload developer handing a marketing site to a client has three choices today, and each fails in a different way.

1. **Stock Payload: blocks field plus Live Preview.** Payload 3 ships a blocks field, a Live Preview pane, drafts with versions, and localization ([docs](https://payloadcms.com/docs/live-preview/overview)). The edit screen is a long stack of collapsible forms with the preview squeezed beside it. The client edits block 7 of 12 by scrolling a form, not by clicking the section they can see. Live Preview also needs each site to wire `useLivePreview` or `RefreshRouteOnSave` into its frontend by hand. SEO, a sitemap, robots.txt, JSON-LD and page types are separate jobs every site repeats. The official SEO and redirects plugins help, but nothing ties them into one page model.
2. **Free-form visual builders.** [`payload-canvas`](https://www.npmjs.com/package/payload-canvas) (0.6.37, MIT, about 1,760 downloads a week in December 2026) gives the editor nested layout blocks with Tailwind styling, templates and AI editing over MCP. [`@delmaredigital/payload-puck`](https://delmaredigital.github.io/payload-puck) (0.12.7, MIT, about 2,250 a week) embeds the Puck drag-and-drop editor. Both hand design control to the person editing. On a client site that means a client can break the layout, pick off-brand colours, or nest a grid inside a grid until mobile falls apart. The developer has no clean way to say "this section has a heading, a subheading and two buttons, and nothing else".
3. **Older or thin plugins.** [`payload-visual-editor`](https://www.npmjs.com/package/payload-visual-editor) (last release March 2024, 74 downloads a week) and [`@orion-studios/payload-visual-builder`](https://www.npmjs.com/package/@orion-studios/payload-visual-builder) (0.1.4, 20 a week) are not maintained enough to put on a client site.

Download figures are from the npm downloads API for 5 to 11 December 2026.

The shared flaw: the options are either a form-first editor with a preview bolted on, or a design tool that trusts the client with design. Nobody ships the middle: developer-locked sections, a click-the-section editor, and a preview that is the real page.

The gap is that middle. It is the product.

## The value

A client opens "About" in the Payload admin and clicks Edit page. The screen goes full width. On the left is a list of sections, each labelled by its own heading ("We build for the Gulf", not "Block 4"). In the middle is the actual About page, rendered by the site's own Next.js components and stylesheet. They click the testimonials section in the preview. The left panel swaps to that section's fields. They change a quote and the preview updates a moment after they stop typing. They switch to Arabic and the page flips right to left, and they notice the Arabic headline wraps onto three lines on mobile, so they shorten it. They click Publish. The live page changes; until then it did not.

The interaction difference from Payload's stock edit view: the client navigates by clicking what they see, and edits one section at a time instead of scrolling a form of every section.

Versus payload-canvas and payload-puck, the user gets:

- Sections the developer defines in code : the client fills in content and cannot change the design, so a client site still looks like the site a month later.
- The preview is the production render : same React Server Components, same layout, same CSS, so there is no "it looked different in the editor".
- Multi-language and RTL in one page tree : one section order, per-locale values, `dir` and `hreflang` handled. GCC clients need Arabic and this is where retrofitting hurts most.
- SEO, sitemap, robots.txt, slug redirects and a JSON-LD graph out of the box : the work every marketing site repeats.
- Page types (services, products, case studies) with their own fields and listings : on the same collection and the same editor.

What it deliberately is not: a design tool. Clients do not create block types, set arbitrary colours or build layouts from primitives. Creating block types from the admin is parked for v2 at the earliest. Teams who want clients designing freely should use payload-canvas or payload-puck. Payload Atelier does not own app pages or headless-only frontends either: a site that renders somewhere other than the Payload app's own Next.js frontend is out of scope.

## Product category

A page builder plugin for Payload CMS 3. It competes with payload-canvas and payload-puck for "the visual editor on a Payload marketing site", and with stock Payload for "should I add a plugin at all". It sits where those two meet: more structured than the builders, more visual than stock Payload, and with the SEO and multi-language layer neither ships as one piece.

## Business model and licence

Free and open source, MIT, the same as Filament Atelier. No paid tier, no hosted service. Published to npm as `@binafold/payload-atelier` under the Binafold org (binafold.com), the developer agency behind the plugin. Source on GitHub under `Abdulkader-Safi/payload-atelier`, with Binafold credited in the README and `package.json`.

MIT because Payload itself is MIT, the competitors are MIT, and a client site must be able to ship it without a licence conversation.

## Platforms

Day one: Payload 3.x (latest minor, with a supported floor set in Stage 4) on Next.js 16, Node per Payload's own minimum. Any database adapter Payload supports (Postgres, SQLite, MongoDB), because the plugin only uses Payload collections and globals and never raw SQL. The admin editor runs in current desktop Chrome, Safari and Firefox, plus Edge as Chromium. The public pages render on any browser the host site supports.

Later: nothing planned beyond following Payload's own majors (Payload 4 when it ships).

## What success looks like

One year in (December 2027): Safi's own site runs on Payload Atelier and its pages are edited only through it. At least one dsrpt client site is live on it, with the client publishing pages without a developer. The repo carries the `payload-plugin` GitHub topic and appears in Payload's community plugin listings, and installing it into a fresh `create-payload-app` project takes under 10 minutes following the README.

Signals to watch:

- Install to first published page on a fresh Payload project: under 10 minutes.
- Open bugs labelled "install" on GitHub: zero at each release.
- Personal project running on it for at least 2 months before any client site.
- npm weekly downloads: tracked, no target in year one.

## UI and product references

- **Filament Atelier's editor** (`Projects/atelier`, screenshots in its `Docs/screenshots/`). Keep: one left sidebar that swaps between the section list and the selected section's settings; the iframe beside it; a width switcher at fixed device widths; locale switcher; sections labelled by their own heading; click a section in the preview to select it; hidden sections shown dimmed in the editor and absent publicly.
- **Filament Atelier's page settings screen.** Keep: a tab per locale holding the slug, the meta fields and share image, the canonical URL, plus the noindex and exclude-from-sitemap toggles; structured data fields revealed by page type.
- **Payload's native admin.** Keep its look: the editor must feel like part of the Payload admin (its CSS variables, dark mode, its field components for block forms), not a different app.
- **payload-puck's editor** ([demo](https://delmaredigital.github.io/payload-puck)). Reference only for how a full-screen custom view mounts inside Payload's admin. Not a model for the interaction.

---

### Open questions

None.

### Assumptions confirmed

1. **Editor placement : RESOLVED.** Its own full-screen admin view, Filament-style, with block forms built from Payload's own field components.
2. **Rendering : RESOLVED.** The plugin ships the renderer. Blocks are React Server Components in the host app; the plugin ships the page render component and a catch-all route helper for the Next.js frontend.
3. **v1 scope : RESOLVED.** Parity with Filament Atelier 1.2, plus the gaps on its "not built yet" list: undo and redo, inserting a section anywhere, a revisions UI.
4. **Block library : RESOLVED.** Filament's ten (hero, features, logo wall, testimonials, CTA, FAQ, rich text, image, gallery, collection) plus header, footer, contact form and raw HTML.
5. **Business model : RESOLVED.** Public open-source product, MIT. Used on personal projects first, client projects once proven.
6. **Support range : RESOLVED.** Latest Payload 3.x with a floor set in Stage 4, Next.js 16, any database adapter.
7. **Package name : RESOLVED.** `@binafold/payload-atelier`, under the Binafold npm org Safi created on 2026-12-13. This replaces the earlier choice of unscoped `payload-atelier` from the same day.
8. **GitHub repo : RESOLVED.** `Abdulkader-Safi/payload-atelier`, matching `filament-atelier`. Confirmed again after the npm rename.
9. **Content models : RESOLVED.** Block keys and field names match Filament Atelier where Payload allows it. Data portability between the two is not promised.
