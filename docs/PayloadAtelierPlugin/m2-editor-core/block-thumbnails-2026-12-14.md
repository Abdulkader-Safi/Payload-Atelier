---
id: "block-thumbnails-2026-12-14"
status: "done"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-14T05:54:56.000Z"
modified: "2026-12-14T05:54:56.000Z"
labels: ["m2", "editor"]
order: 19
---

# Optional block thumbnails in the picker

Covers: FR-EDIT-09 (amended 2026-12-14 at Safi's request).

A block may set `thumbnail` (an image URL, public path or data URI) in `defineBlock`. The picker shows it above the block's icon and label; blocks without one look as before.

## Acceptance

- [x] FR-EDIT-09 [Must]: the picker shows a block's thumbnail when it has one. Check: the dev Note block shows its SVG thumbnail and Rich text shows none.

> [!note] Done 2026-12-14
> Spec: 03 (FR-EDIT-09), 05 (`defineBlock`) and 06 updated with dated Changes notes. Code: `thumbnail` on `BlockDefinition` and `BlockMeta`, rendered in `BlockPicker` as a 16:9 image. The dev Note block has an inline SVG thumbnail. Test: the picker e2e test checks both cases.
