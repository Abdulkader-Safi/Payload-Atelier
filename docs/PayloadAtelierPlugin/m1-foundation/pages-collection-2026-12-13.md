---
id: "pages-collection-2026-12-13"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T13:32:45.000Z"
labels: ["m1", "database"]
order: 4
---

# atelier-pages collection with drafts and per-locale paths

Covers: FR-PUB-01, FR-PUB-03, FR-I18N-01, FR-I18N-02, FR-I18N-03.

The `atelier-pages` collection (slug overridable): title, pageType, layout, localized slug, computed localized `path`, `isHome`, non-localized `sections` blocks field, plus stub SEO and schema groups. Versions with drafts, autosave interval 500 ms, `maxPerDoc` from `revisions.keep`. Field tables are in `docs/spec/05-tech-requirements.md`.

## Acceptance

- [ ] FR-PUB-01 [Must]: Editing never changes the live page. The public route serves only the last published version. Check: edit, don't publish, reload the public page: old content.
- [ ] FR-PUB-03 [Must]: A page that has never been published returns 404 publicly. Check: 404.
- [ ] FR-I18N-01 [Must]: The plugin uses the site's Payload localization config: its locales, default locale and each locale's RTL flag. One locale, or none, works. Check: a site with no localization config gets single-language pages with no locale switcher and no locale prefixes.
- [x] FR-I18N-02 [Must]: All locales share one section order and structure per page. Translated values live inside the same sections. Check: reorder in English, and Arabic follows.
- [ ] FR-I18N-03 [Must]: The default locale lives at `/{slug}`; other locales at `/{locale}/{slug}`. Each locale has its own slug. Check: the About page answers at `/about` and `/ar/من-نحن`.

> [!note]
> Milestone M1: foundation and public rendering. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built `src/collections/pages.ts`: `title` (localized), Payload's `slugField` (localized, unique per locale) with a slugify that keeps letters in any script, so `من نحن` gives `من-نحن`. Also a computed localized `path`, a single `isHome` checked by query in `beforeValidate`, a `layout` select (hidden with fewer than two layouts) and the non-localized `sections` blocks field built from the registry. Versions use drafts with 500 ms autosave, and `maxPerDoc` comes from `revisions.keep`. Anonymous reads see published pages only. Create, update and delete need a login unless `access` overrides them.

With no layouts registered, the plugin uses a built-in bare layout named `default`, so the select always has an option. `pageType` waits for M6. SEO and schema groups wait for M7 and M8.

`test/int/pages.int.spec.ts` passes on SQLite, Postgres 17 and in-memory MongoDB (7 tests). It covers paths per locale, one shared section order, a draft leaving the published doc alone, a never-published page invisible to visitors, one home page, `enabled: false` giving identical fields, and a config with no localization.

Fixed on the way: the MongoDB connect flake. `dev/db.ts` now starts a one-member replica set and waits for it. Five runs in a row passed.

FR-PUB-01, FR-PUB-03, FR-I18N-01 and FR-I18N-03 are proven at the data layer. Their public-route checks land with the render pipeline.
