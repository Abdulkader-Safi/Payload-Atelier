# Payload Atelier (`@binafold/payload-atelier`)

A visual page builder for Payload CMS 3, built as a Payload plugin.

A developer defines the sections in code. The client builds pages from them in a full-screen editor and watches the real page render beside them as they type. The public site stays server-rendered by Next.js, in as many languages as the site needs, right to left included.

It is the Payload port of [Filament Atelier](https://github.com/Abdulkader-Safi/filament-atelier), which does the same job for Laravel and Filament and runs on client sites today.

## Status

**In design. Nothing to install yet.** The spec is written and signed off. The build starts with a set of spikes on the risky parts, and `0.1.0` ships once all the milestones in the spec are done. Watch the repo for the first release.

The package will be `@binafold/payload-atelier` on npm, published by [Binafold](https://binafold.com).

## The idea

A page is a list of typed sections stored in Payload. Each section type is one definition and one React Server Component, both written by the developer. Register a block and it shows up in the editor's section picker. Adding a block never means editing plugin code.

The client can't restyle anything. They fill in the fields the block author wrote, and that's what keeps a client site looking right six months after handover. If you want clients designing freely, [payload-canvas](https://www.npmjs.com/package/payload-canvas) and [payload-puck](https://delmaredigital.github.io/payload-puck) are built for that.

The editor puts the section list on the left and a live preview beside it. Selecting a section swaps the list for its settings. The preview is the site's own page, rendered from the draft through the site's own components and stylesheet. A headline that wraps onto three lines on mobile shows up before anyone publishes it.

Editing writes to a draft. The live page changes only when someone presses Publish.

## Planned for v1

- A full-screen editor that sits inside the Payload admin and uses its theme in light and dark mode. You can add a section anywhere, drag or keyboard-move it, duplicate it, or hide it. Deleting asks first. Undo and redo cover the whole editing session.
- A live preview at fixed device widths, phone included. Click a section in the preview to edit it.
- 14 bundled blocks, styled with Tailwind 4 like Payload's website template: hero, features, logo wall, testimonials, CTA, FAQ, rich text, image, gallery, collection, header, footer, contact form (through the official form-builder plugin) and raw HTML (off by default).
- Page types: services, products, case studies. Each gets its own sidebar entry, fields, starter sections and listing cards, all sharing one collection and one editor.
- Layouts picked per page, and design tokens as CSS variables that read your shadcn theme when you have one.
- Every locale in your Payload localization config, sharing one section order, each with its own slug and SEO fields. `lang`, `dir` and `hreflang` are set for you.
- Drafts, revisions through Payload's own versions view, and signed preview links that expire.
- Meta and Open Graph tags, a sitemap, `robots.txt`, and a 301 whenever a published page's slug changes.
- One JSON-LD graph per page: the organisation, the site, the page, breadcrumbs, and a type picked from ten. FAQ blocks describe themselves.
- Named navigation menus with drag-and-drop nesting.
- The admin screens in English and Arabic.

## Install (planned)

This is the target, not something that works today.

```bash
pnpm add @binafold/payload-atelier
```

```ts
// payload.config.ts
import { atelier, defaultBlocks } from "@binafold/payload-atelier";

export default buildConfig({
  // ...
  plugins: [atelier({ blocks: defaultBlocks })],
});
```

```ts
// app/(frontend)/[[...path]]/page.tsx
// Delete the template's app/(frontend)/page.tsx first: Next won't serve "/" from both.
import config from "@payload-config";
import { atelierPage } from "@binafold/payload-atelier/next";

const { default: Page, generateMetadata } = atelierPage(config);
export default Page;
export { generateMetadata };

// app/(frontend)/sitemap.xml/route.ts
import config from "@payload-config";
import { atelierSitemap } from "@binafold/payload-atelier/next";

export const GET = atelierSitemap(config);

// app/(frontend)/robots.txt/route.ts
import config from "@payload-config";
import { atelierRobots } from "@binafold/payload-atelier/next";

export const GET = atelierRobots(config);
```

A site that already has its own `[slug]` route, such as Payload's website template, can't add `[[...path]]` beside it. Keep the route and hand over to Atelier when its own pages have no match, passing the slug as `path` and the search params along (the preview token travels in them). `examples/website/src/app/(frontend)/[slug]/page.tsx` does exactly this.

If the site uses Tailwind 4, add one line after its Tailwind import so the bundled blocks get styled. Payload's blank template has no Tailwind, and there the blocks render unstyled until you add it.

```css
/* app/(frontend)/globals.css */
@import "@binafold/payload-atelier/tailwind.css";
```

On Postgres or SQLite, run `payload migrate:create` and `payload migrate` afterwards. The target is under 10 minutes from a fresh `create-payload-app` project to a first published page.

## Requirements (planned)

- Payload `^3.96` and Next.js `^16.4.5`
- Node `^22.23.5`, `^24.22.3` or `>=26.13.1`, following Payload
- Any Payload database adapter: Postgres, SQLite or MongoDB
- Tailwind 4 for the bundled blocks' styling. Blocks you write yourself can use anything.

## What it won't do

- Let clients create block types from the admin. Maybe in v2, and on purpose not before.
- Colour pickers, free spacing or layout grids for clients.
- Different section orders per language. One tree per page is the model.
- Headless frontends outside the Payload app. The preview is the page rendered by the Payload app's own Next.js frontend.
- Multi-tenancy.

## The spec

Everything above comes from `docs/spec/`. Start with [`06-build-spec.md`](docs/spec/06-build-spec.md), the hand-off for the build. Files 01 to 05 hold the reasoning: the [product](docs/spec/01-product.md), [users](docs/spec/02-users.md), [requirements](docs/spec/03-requirements.md), [tech decisions](docs/spec/04-tech-decisions.md) and the [technical blueprint](docs/spec/05-tech-requirements.md).

## Licence

MIT. It covers Payload Atelier's own code, not its dependencies or anything you put in your own blocks.
