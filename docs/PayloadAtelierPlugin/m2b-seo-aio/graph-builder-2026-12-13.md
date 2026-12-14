---
id: "graph-builder-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m8", "schema"]
order: 44
---

# JSON-LD graph builder

Covers: FR-SCHEMA-02, FR-SCHEMA-04, FR-BLOCK-08.

Port Filament's `Schema/Graph` and `StructuredData`: nodes from site, page, breadcrumbs, type and blocks, merged by `@id`, pruned, escaped. Fixtures from Filament's tests.

## Acceptance

- [ ] FR-SCHEMA-02 [Must]: Every public page emits one JSON-LD graph: Organization (or the subtype), WebSite, WebPage, a BreadcrumbList from the slug path, and the page's structured data type, linked by `@id`. Check: Google's Rich Results Test parses a service page's graph with no errors.
- [ ] FR-SCHEMA-04 [Must]: Blocks can contribute nodes; nodes sharing an `@id` merge, so two FAQ blocks make one `FAQPage`. Check: a page with two FAQ blocks emits one `FAQPage` with all questions.
- [ ] FR-BLOCK-08 [Must]: A block can contribute JSON-LD nodes built from its own fields (see FR-SCHEMA-04). Check: the bundled FAQ block adds an `FAQPage` node with no extra setup.

> [!note]
> Milestone M8: structured data. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
