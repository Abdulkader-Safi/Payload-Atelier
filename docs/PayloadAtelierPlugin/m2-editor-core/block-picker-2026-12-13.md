---
id: "block-picker-2026-12-13"
status: "backlog"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m2", "editor"]
order: 15
---

# Block picker and insert anywhere

Covers: FR-EDIT-09, FR-EDIT-10.

`GET /api/atelier/block-registry` filtered by page type. Picker modal grouped by category with search over 12 blocks. Add above, add below and add at end.

## Acceptance

- [ ] FR-EDIT-09 [Must]: Lina adds a section from a picker that lists the allowed blocks grouped by category, with icons and labels. Check: the picker shows each category once, with its blocks under it.
- [ ] FR-EDIT-10 [Must]: Lina inserts a new section at any position: above or below any existing section, as well as at the end. Check: "add below" on section 2 makes the new section third.

> [!note]
> Milestone M2: editor core. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
