---
id: "menus-view-2026-12-13"
status: "done"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T09:48:04.000Z"
labels: ["m4", "menus", "admin"]
order: 29
---

# Menus editing view

Covers: FR-MENU-02.

Custom view: location tabs, two-level sortable tree where items nest and promote by drag or buttons, item drawer, locale switcher, explicit save, unsaved-changes prompt.

## Acceptance

- [x] FR-MENU-02 [Must]: Lina edits each location's items from a Menus screen: add, edit, drag to reorder, nest one level, promote back out, hide without deleting, delete with confirmation. Check: each action shows on the public site straight away, because menus have no publish step and the public header reads the saved menu on every request.

> [!note]
> Milestone M4: site details and menus. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: `src/admin/MenusView.tsx` replaces the global's edit view, so Payload's own "Menus" nav link (group Atelier) opens it. A tab per location, the items as one sortable list with an indent per level (`src/admin/menuTree.ts`: flatten, rebuild, move with children, nest and promote within the location's depth), drag handles, Out and In buttons, Delete with a browser confirm that counts the children going with it, and an item form (label, page or web address with the safe-URL message as you type, new tab, hidden). A language switcher reloads in that locale, asking first if there are unsaved changes. Save is explicit; leaving with unsaved changes asks first.

Deviation: the screen lives at `/admin/globals/atelier-menus` (the global's own URL), not `/admin/atelier/menus`, so the nav link needs no extra component.

Tests: `src/admin/menuTree.test.ts` (4) and `dev/e2e/menus.e2e.spec.ts`: both locations show; add a page link and two web addresses, nest one, save, and the public header shows the tree; promote it and hide another, save, header follows; drag to the top, save, header follows; delete with confirm, save, gone. An unsafe address shows the message and the save is refused.
