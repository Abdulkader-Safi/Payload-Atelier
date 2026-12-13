---
id: "spike-block-filter-2026-12-13"
status: "todo"
priority: "critical"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m0", "spike", "page-types"]
order: 5
---

# Spike: restrict allowed blocks per page type

Check whether `filterOptions` on a blocks field limits the allowed blocks per page type in Payload 3.96.

- [ ] Works, or doesn't, recorded in `PROGRESS.md`

> [!warning] Fallback
> Filter the editor's picker and reject disallowed blocks in a `validate` function.

> [!note]
> Throwaway spike in `dev/`, not shipped code. Exit criteria in `docs/spec/06-build-spec.md`, section 8, M0.
