# Users and usage

Status: signed off 2026-12-13

> Changes: 2026-12-13, npm package renamed from unscoped `payload-atelier` to `@binafold/payload-atelier`. Safi created the Binafold npm org (binafold.com) as the plugin's developer agency. The GitHub repo stays at `Abdulkader-Safi/payload-atelier`.

## Personas

### Primary: "Karim," the Payload developer

- **Background:** Builds marketing sites for clients, alone or in a small agency, on Payload 3 and Next.js. Ships three to six sites a year. Writes TypeScript daily and knows Payload's config, collections, blocks field and access functions. Some clients are in the GCC and need Arabic.
- **What drives them:** Handing over a site the client can run without calling them for every headline change, while knowing the client can't break the design. Not rebuilding SEO, sitemaps and a page model on every project. Picking dependencies that will still be maintained next year.
- **Current workaround:** Starts from Payload's website template, which ships a pages collection with a blocks field, Live Preview and the SEO plugin. Then spends days per site on what it lacks: wiring Live Preview into the frontend, page types, JSON-LD, hreflang across locales, RTL fixes. Or tries payload-puck or payload-canvas and then has to stop the client from restyling everything.
- **Tech comfort:** High. Will run `pnpm add`, edit `payload.config.ts`, add a route file and write React Server Components. Will not tolerate an install that needs patching `node_modules`, a custom webpack config, or a second build step.
- **Relationship to client control:** "The client edits content. I own the design."
- **Devices and environment:** macOS or Linux laptop, VS Code or similar, Node LTS, pnpm or npm, local Postgres or SQLite, deploys to Vercel or a VPS. English.

### Secondary: "Lina," the client marketing manager

- **Background:** Runs marketing for a mid-sized company (a clinic group, a contractor, a hospitality brand) that paid an agency for its site. Updates pages weekly: a new service, a campaign landing page, a changed opening time. Works in English and Arabic.
- **What drives them:** Getting a page live today without waiting for the agency. Seeing exactly what visitors will see before publishing, in both languages and on a phone.
- **Current workaround:** Emails the agency and waits days. Or edits a long form in an admin panel, publishes, then checks the live site on their phone and finds the Arabic heading wrapped badly.
- **Tech comfort:** Uses Google Docs and Canva comfortably. Will not edit code, Markdown or JSON. Doesn't know what a slug or a canonical URL is until the field explains it.
- **Relationship to client control:** "I want to change the words and photos myself. I don't want to design."
- **Devices and environment:** Edits on a laptop (13 to 16 inch screen) in Chrome or Safari. Checks results on an iPhone. Admin language Arabic or English.
- **Why they matter:** Karim picks Payload Atelier because Lina can use it. If Lina calls Karim after handover, the plugin failed.
- **Why not the beachhead:** Lina never chooses the plugin. They meet it after Karim installed it, so the install and the block-authoring docs decide adoption.

### Not the target

- Designers or site owners who want to build layouts visually from primitives. Use payload-canvas or payload-puck. Payload Atelier won't add free styling, arbitrary colour pickers or nested layout grids to please them.
- Headless setups where the frontend is a separate app (Astro, Nuxt, a different Next.js deploy). The preview is the production render from the Payload app's own Next.js frontend, so those setups are out.
- App builders who use Payload as a backend for dashboards or SaaS data. Payload Atelier is for public marketing pages.

## Roles and permissions

Payload Atelier adds no roles. Each site's existing Payload access control decides who can do what. The plugin calls the access functions on its own collections and globals, and the developer can pass their own functions through plugin options.

| Action | Governed by |
|--------|-------------|
| Open the editor for a page | `update` access on the pages collection |
| Save draft changes | `update` access on the pages collection |
| Publish or unpublish | `update` access plus Payload's versions/drafts rules; a `publish` access option the developer can set separately |
| Create or delete a page | `create` and `delete` access on the pages collection |
| Restore a revision | `update` access on the pages collection |
| Edit site details, menus, design token choices | `update` access on the matching global |
| View a draft preview link | A signed, expiring token, no login needed |

Typical setup Karim configures: Lina's account can draft and publish pages and menus, and cannot touch site details or users. The README shows this as an example config, not a default.

## Jobs to be done

- When **Karim starts a new client site**, they want to **install one plugin and get pages, an editor, SEO and a sitemap working**, so they can **spend the project budget on the client's blocks instead of plumbing**.
- When **Karim needs a section the client asked for**, they want to **write one block definition and one React component**, so they can **see it in the section picker without touching plugin code**.
- When **Karim models services or products**, they want to **declare a page type with its own fields and card**, so they can **give the client a "Services" sidebar entry and a listing block for free**.
- When **Karim hands the site over**, they want to **lock what the client can change to the fields they defined**, so they can **trust the site still looks right in six months**.
- When **Lina launches a campaign**, they want to **build a page from existing sections and see it live as they type**, so they can **publish the same day without the agency**.
- When **Lina edits the Arabic version**, they want to **switch locale in the editor and see the page right to left**, so they can **catch a bad wrap before visitors do**.
- When **Lina makes a mistake**, they want to **undo it, or restore last week's published version**, so they can **fix it without calling Karim**.
- When **Lina renames a page that ranks**, they want **the old URL to keep working**, so they can **not lose search traffic they didn't know depended on it**.
- When **Lina wants a colleague to review a draft**, they want to **send a preview link**, so they can **get sign-off without giving them an admin account**.

## Primary user journey

This is Karim's journey; Lina's starts at step 5.

1. **Discovery:** Karim searches npm or the `payload-plugin` GitHub topic for "Payload page builder", or sees it in the Payload Discord. The pitch that lands: "Your blocks, a full-screen editor with the real page beside it, Arabic and SEO built in."
2. **Setup:** `pnpm add @binafold/payload-atelier`, add `atelier({ blocks: defaultBlocks })` to `plugins` in `payload.config.ts`, add one catch-all route file to the frontend, run the migration (Postgres or SQLite) or nothing (Mongo). Under 10 minutes on a fresh `create-payload-app` project.
3. **First use:** Opens the admin, sees a Pages entry, creates "Home", clicks Edit page. The full-screen editor opens with an empty canvas and a prompt to add a section.
4. **Aha moment:** Adds a hero, types a headline, and watches the real page update in the iframe a moment later, styled by the site's own CSS. Switches to mobile width and Arabic, and it flips right to left.
5. **Optional power-up:** Writes a custom block (a definition plus a React component) and a page type for services, and sees both in the editor after a dev server reload.
6. **Finish:** Publishes. The page is live at `/` and `/ar`, with meta tags, hreflang, JSON-LD and a sitemap entry. Karim hands the admin login to Lina.
7. **Ongoing use:** Lina edits pages weekly. Karim comes back only to add a new block type.

## Core loop

**The repeated action:** open a page -> click a section in the preview -> edit its fields -> watch the preview update -> publish.

**What pulls users back:**

- For Lina: every content change is theirs to make the same day, and the preview means no post-publish surprises on mobile or in Arabic.
- For Karim: the next client site starts with the editor and SEO already working, plus the custom blocks from the last project, copied across as files.

## Locale and accessibility

- **Public site languages:** Whatever the site's Payload `localization` config declares: one locale or many. Each locale's `rtl` flag drives `dir`. Arabic is the tested RTL case.
- **Admin and editor UI languages:** English and Arabic in v1. The editor follows Payload's admin language, and in Arabic the whole editor runs right to left. A string missing from Arabic falls back to English. Other languages come from contributors after v1, using the same translation file format.
- **Accessibility:** WCAG 2.2 AA for the editor and for the markup of the 14 bundled blocks. Every drag action has a keyboard path (up and down buttons). Focus moves to the settings pane when a section is selected, and back to its row on return. All icon buttons carry labels. Bundled image blocks require alt text.
- **Formats:** Dates in the editor and revisions list use the admin locale's format. Opening hours in site details use 24-hour time.
- **Fonts:** The editor uses Payload's admin fonts. The public RTL font stack follows `dir`, not the locale code, so any RTL locale gets it.
- **Devices:** The full-screen editor needs a desktop or laptop viewport of 1024 px or wider. Below that it shows a message suggesting a larger screen, and the page settings screen still works. Public pages are responsive by the host site's own CSS.

---

### Open questions

None.

### Assumptions confirmed

1. **Primary persona : RESOLVED.** The developer (Karim). The client editor (Lina) is secondary and the reason the developer chooses it.
2. **Roles : RESOLVED.** No plugin roles. Payload's own access control governs every action.
3. **Admin UI languages : RESOLVED.** English and Arabic in v1, Arabic running RTL, English fallback.
4. **Accessibility : RESOLVED.** WCAG 2.2 AA for the editor and the bundled blocks.
5. **Minimum editor viewport : RESOLVED.** 1024 px wide. Below that the editor shows a "use a larger screen" message; the page settings screen stays usable on a tablet. Safi accepted the recommended default on 2026-12-13.
6. **Publish permission : RESOLVED.** An optional `access.publish` plugin option, defaulting to the same rule as `update`, so a site can split drafting from publishing without the plugin inventing roles. Accepted 2026-12-13.
