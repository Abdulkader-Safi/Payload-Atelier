---
id: "menus-global-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m4", "menus"]
order: 28
---

# Menus global and getMenu

Covers: FR-MENU-01, FR-MENU-03, FR-MENU-04.

`atelier-menus` global generated from declared locations, items with localized label, page or URL link, new tab, hidden, children to the declared depth. `getMenu(location, locale)` resolves page links to current paths and drops hidden items.

## Acceptance

- [ ] FR-MENU-01 [Must]: Karim declares named menu locations (for example `main`, `footer`) in options, each with a maximum nesting depth (default 1 level of children). Check: both show on the Menus screen.
- [ ] FR-MENU-03 [Must]: A menu item links to an Atelier page (following its slug per locale) or to a custom URL, with a per-locale label and an open-in-new-tab option. Check: renaming a linked page's slug updates the menu link with no menu edit.
- [ ] FR-MENU-04 [Must]: Menu data is available to any component through an exported function that returns a location's tree for a locale, with hidden items removed. Check: a custom header renders `main`.

> [!note]
> Milestone M4: site details and menus. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
