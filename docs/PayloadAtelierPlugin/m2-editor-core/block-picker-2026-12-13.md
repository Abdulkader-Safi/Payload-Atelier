---
id: "block-picker-2026-12-13"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T05:42:54.000Z"
labels: ["m2", "editor"]
order: 15
---

# Block picker and insert anywhere

Covers: FR-EDIT-09, FR-EDIT-10.

`GET /api/atelier/block-registry` filtered by page type. Picker modal grouped by category with search over 12 blocks. Add above, add below and add at end.

## Acceptance

- [x] FR-EDIT-09 [Must]: Lina adds a section from a picker that lists the allowed blocks grouped by category, with icons and labels. Check: the picker shows each category once, with its blocks under it.
- [x] FR-EDIT-10 [Must]: Lina inserts a new section at any position: above or below any existing section, as well as at the end. Check: "add below" on section 2 makes the new section third.

> [!note]
> Milestone M2: editor core. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: `BlockPicker`, a native modal `<dialog>` that groups blocks by category ("Content" when a block names none), shows each block's Heroicon and label, and searches by label with a no-match line. Each row has a menu with Add above and Add below; "Add section" at the end of the list, and "Add your first section" on an empty page. The reducer's `insert` puts the new row in place and opens its settings. New rows get a 24-hex id and a copy of the block's defaults; translated defaults only seed the default locale.

Deviation (in PROGRESS): no `GET /api/atelier/block-registry` yet. The view already has the list; the endpoint comes with page-type filtering in M6.

Tests: 2 reducer tests, and 2 e2e tests: "Add below" on section 2 lands third and saves, the picker lists each category once and searches; an empty page adds its first section with the hero defaults.
