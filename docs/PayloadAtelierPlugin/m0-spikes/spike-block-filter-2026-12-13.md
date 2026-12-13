---
id: "spike-block-filter-2026-12-13"
status: "done"
priority: "critical"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T12:00:57.000Z"
labels: ["m0", "spike", "page-types"]
order: 5
---

# Spike: restrict allowed blocks per page type

Check whether `filterOptions` on a blocks field limits the allowed blocks per page type in Payload 3.96.

- [x] Works, or doesn't, recorded in `PROGRESS.md`

> [!warning] Fallback
> Filter the editor's picker and reject disallowed blocks in a `validate` function.

> [!note]
> Throwaway spike in `dev/`, not shipped code. Exit criteria in `docs/spec/06-build-spec.md`, section 8, M0.

## Done

Passed. `filterOptions` on the blocks field rejects disallowed blocks on save (all three adapters) and limits the native block picker live when the page type changes. The allowed list reaches the client as `blocksFilterOptions` in form state. No fallback.
