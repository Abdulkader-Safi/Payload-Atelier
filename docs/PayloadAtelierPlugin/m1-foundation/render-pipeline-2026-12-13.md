---
id: "render-pipeline-2026-12-13"
status: "backlog"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m1", "rendering"]
order: 6
---

# Public rendering: resolvePage, AtelierPage and RenderBlocks

Covers: FR-INSTALL-03, FR-BLOCK-06, FR-BLOCK-07, FR-I18N-04, FR-I18N-05, FR-RENDER-01, FR-RENDER-02, FR-RENDER-03, FR-RENDER-04.

`resolvePage` (published page, then redirect, then type index, then not found), the catch-all `AtelierPage`, `RenderBlocks` with a per-section error boundary, locale from the first path segment, `lang` and `dir`. Blocks get `BlockProps` collapsed to the locale with fallback. Unknown block types render nothing publicly and a warning in the editor.

## Acceptance

- [ ] FR-INSTALL-03 [Must]: Karim adds the public routes by creating three route files in the frontend (the catch-all page, `sitemap.xml` and `robots.txt`), each a one-line re-export of what the plugin provides. Check: with the three files in place, `/`, `/{slug}` and `/{locale}/{slug}` render Atelier pages, and both `/sitemap.xml` and `/robots.txt` respond. The host app's other routes still take priority.
- [ ] FR-BLOCK-06 [Must]: The block component receives its fields already collapsed to the current locale, with translation fallback and token references resolved, plus the block id, the locale, an `editing` flag and its rendered children. Check: a component reading a translated field gets a plain string, and gets the default-locale value when the current locale is empty.
- [ ] FR-BLOCK-07 [Must]: A block type the registry doesn't know (removed from config, renamed) renders nothing on the public page and a visible warning in the editor, without throwing. Check: removing a block from config leaves pages using it rendering, minus that section, with a warning row in the editor.
- [ ] FR-I18N-04 [Must]: A missing translation falls back to the default locale's value on the public page and in the preview. Check: an untranslated Arabic heading shows the English one. Never an empty tag.
- [ ] FR-I18N-05 [Must]: Every rendered page carries `lang` and `dir` for its locale. Check: the Arabic page has `lang="ar" dir="rtl"` on its root element.
- [ ] FR-RENDER-01 [Must]: Public pages are server-rendered: full content is in the initial HTML with JavaScript disabled, in every locale. Check: `curl` of a published page contains every visible section's text.
- [ ] FR-RENDER-02 [Must]: The plugin adds no client JavaScript to public pages. Any client JS comes from blocks that opt into it. Check: a page of bundled static blocks (hero, features, CTA) ships no JS from the plugin.
- [ ] FR-RENDER-03 [Must]: The plugin exports the pieces Karim needs to render outside the catch-all route: the page renderer, the head metadata generator, the tokens style tag and the JSON-LD component. Check: a custom route renders an Atelier page using only exported pieces.
- [ ] FR-RENDER-04 [Must]: The plugin exports a function that looks up a published page by path and locale, for Karim's own code. Check: calling it with `/ar/services/x` returns that page's published data.

> [!note]
> Milestone M1: foundation and public rendering. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
