---
id: "reorder-duplicate-hide-2026-12-13"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T05:47:45.000Z"
labels: ["m2", "editor", "a11y"]
order: 16
---

# Reorder and duplicate sections, plus hide

Covers: FR-EDIT-11, FR-EDIT-12, FR-EDIT-13.

dnd-kit sortable list plus move up and move down buttons that work from the keyboard. Duplicate lands below with a new id. Hidden sections dim in the preview and vanish publicly.

## Acceptance

- [x] FR-EDIT-11 [Must]: Lina reorders sections by drag and drop, and by move up and move down buttons that work from the keyboard. Check: both work.
- [x] FR-EDIT-12 [Must]: Lina duplicates a section, which lands directly below the original with a new id. Check: editing the copy leaves the original alone.
- [x] FR-EDIT-13 [Must]: Lina hides a section. Hidden sections stay in the editor (shown dimmed in the preview) and are absent from the public page. Check: a hidden section is missing from the published page's HTML.

> [!note]
> Milestone M2: editor core. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: `src/admin/SectionList.tsx`, a dnd-kit sortable list (core 6.3.1 and sortable 10.0.0, the versions Payload's admin already ships). Each row has a drag handle that also works from the keyboard (Space, arrows, Space), and a menu with Move up, Move down, Duplicate, Hide or Show, Add above and Add below. Focus follows a moved row, so repeated keyboard moves work. The reducer gained `move`, `duplicate` and `toggleHidden`. A duplicate is a deep copy with a new id on the row and on every nested row (array items, child blocks), since Postgres keys array rows by id. Hidden rows show dimmed with "Hidden" in the list.

Dimming hidden sections in the preview comes with the preview card.

Tests: 4 reducer tests, and 3 e2e tests: mouse drag, keyboard drag and menu moves saved across a reload; a duplicate below whose edit leaves the original alone; a hidden section missing from the published page's HTML.
