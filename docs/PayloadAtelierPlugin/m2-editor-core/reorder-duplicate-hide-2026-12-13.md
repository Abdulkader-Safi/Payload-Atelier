---
id: "reorder-duplicate-hide-2026-12-13"
status: "backlog"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m2", "editor", "a11y"]
order: 16
---

# Reorder and duplicate sections, plus hide

Covers: FR-EDIT-11, FR-EDIT-12, FR-EDIT-13.

dnd-kit sortable list plus move up and move down buttons that work from the keyboard. Duplicate lands below with a new id. Hidden sections dim in the preview and vanish publicly.

## Acceptance

- [ ] FR-EDIT-11 [Must]: Lina reorders sections by drag and drop, and by move up and move down buttons that work from the keyboard. Check: both work.
- [ ] FR-EDIT-12 [Must]: Lina duplicates a section, which lands directly below the original with a new id. Check: editing the copy leaves the original alone.
- [ ] FR-EDIT-13 [Must]: Lina hides a section. Hidden sections stay in the editor (shown dimmed in the preview) and are absent from the public page. Check: a hidden section is missing from the published page's HTML.

> [!note]
> Milestone M2: editor core. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
