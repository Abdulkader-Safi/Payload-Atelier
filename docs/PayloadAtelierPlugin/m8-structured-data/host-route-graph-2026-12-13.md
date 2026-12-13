---
id: "host-route-graph-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m8", "schema", "api"]
order: 47
---

# Graph for host routes

Covers: FR-SCHEMA-06.

`AtelierJsonLd` and `buildGraph` for the host's own routes, sharing the Organization `@id`.

## Acceptance

- [ ] FR-SCHEMA-06 [Must]: Karim's own routes (a blog post page) can emit the same graph with their own nodes added, through an exported helper or component. Check: a blog route using the helper emits Organization and WebSite plus its Article node, with the publisher pointing at the shared Organization `@id`.

> [!note]
> Milestone M8: structured data. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
