---
id: "menus-global-2026-12-13"
status: "done"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T09:48:03.000Z"
labels: ["m4", "menus"]
order: 28
---

# Menus global and getMenu

Covers: FR-MENU-01, FR-MENU-03, FR-MENU-04.

`atelier-menus` global generated from declared locations, items with localized label, page or URL link, new tab, hidden, children to the declared depth. `getMenu(location, locale)` resolves page links to current paths and drops hidden items.

## Acceptance

- [x] FR-MENU-01 [Must]: Karim declares named menu locations (for example `main`, `footer`) in options, each with a maximum nesting depth (default 1 level of children). Check: both show on the Menus screen.
- [x] FR-MENU-03 [Must]: A menu item links to an Atelier page (following its slug per locale) or to a custom URL, with a per-locale label and an open-in-new-tab option. Check: renaming a linked page's slug updates the menu link with no menu edit.
- [x] FR-MENU-04 [Must]: Menu data is available to any component through an exported function that returns a location's tree for a locale, with hidden items removed. Check: a custom header renders `main`.

> [!note]
> Milestone M4: site details and menus. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: `src/globals/menus.ts`. The `atelier-menus` global exists only when `options.menus` declares locations: a `locations` group with one array per location, items with a localized label, page or web address (localized, through `urlField`), new tab, hidden, and `children` nested to the location's `depth` (default 1). The arrays aren't localized, so every locale shares one structure, like `sections`. Short `dbName`s keep Postgres names under 63 characters. Read access is public; `access.menus` (default: any logged-in user) controls editing. `getMenu(payloadOrConfig, location, locale)`, exported from the main entry, populates only `path`, `isHome` and `_status`, follows page links to the current path in that locale, drops hidden items, links to unpublished pages and URLs `safeUrl` refuses (checked again at render), and an item with no link takes its children with it. The dev layout renders `main` and `footer` through it.

Tests: `test/int/menus.int.spec.ts`: English and Arabic paths and labels, hidden and unpublished items dropped, nesting kept, renaming the slug moves the link with no menu edit, an unknown location is empty, and `javascript:` is refused on save.
