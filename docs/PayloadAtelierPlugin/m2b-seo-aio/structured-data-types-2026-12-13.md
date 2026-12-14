---
id: "structured-data-types-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m8", "schema"]
order: 45
---

# Structured data types and fields

Covers: FR-SCHEMA-03.

Ten types, fields per type from Filament's `PageTypes.php`, names and dates reused from the page.

## Acceptance

- [ ] FR-SCHEMA-03 [Must]: Page settings offer a structured data type from ten: standard, about, contact, listing, article, service, product, event, person, job vacancy. Picking one reveals only the fields it needs, and reuses page data (title, dates) instead of asking twice. Check: picking "service" reveals service fields and emits a `Service` node linked through `mainEntity`.

> [!note]
> Milestone M8: structured data. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
