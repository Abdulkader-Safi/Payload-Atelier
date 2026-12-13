---
id: "type-routes-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m6", "page-types", "rendering"]
order: 38
---

# Type prefixes and index routes

Covers: FR-TYPE-05.

`/services/x` and a generated `/services` index, unless a page with that slug exists.

## Acceptance

- [ ] FR-TYPE-05 [Must]: A page of a type lives under its prefix (`/services/{slug}`). The prefix root (`/services`) renders a generated index of that type, unless the client built a page at that slug, which wins. Check: `/services` lists services; after creating a page with slug `services`, that page renders instead.

> [!note]
> Milestone M6: page types and the collection block. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
