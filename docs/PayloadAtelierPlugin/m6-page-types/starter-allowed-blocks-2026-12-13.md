---
id: "starter-allowed-blocks-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m6", "page-types", "editor"]
order: 37
---

# Starter sections and allowed blocks per type

Covers: FR-TYPE-04, FR-TYPE-06.

Seed starter sections on create. Restrict the picker and validate on save, per the M0 block-filter spike.

## Acceptance

- [ ] FR-TYPE-04 [Must]: A new page of a type starts with that type's starter sections. Check: creating a service opens the editor with the declared starter blocks in place.
- [ ] FR-TYPE-06 [Must]: A page type can restrict which blocks its picker offers. Check: a type allowing only hero, rich text and FAQ shows only those three in its picker.

> [!note]
> Milestone M6: page types and the collection block. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
