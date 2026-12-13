---
id: "nested-blocks-2026-12-13"
status: "backlog"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m1", "api", "blocks"]
order: 9
---

# Nested blocks in the API and renderer

Covers: FR-BLOCK-10.

Should. `allowedChildren` on a block definition, child rows rendered through `RenderBlocks` and passed as `children`. No bundled block uses it; prove it with a test-only columns block.

## Acceptance

- [ ] FR-BLOCK-10 [Should]: A block can render child blocks (nesting), with the allowed child types declared on the parent. Check: a test "columns" block holds two child blocks, and both render and edit.

> [!note]
> Milestone M1: foundation and public rendering. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
