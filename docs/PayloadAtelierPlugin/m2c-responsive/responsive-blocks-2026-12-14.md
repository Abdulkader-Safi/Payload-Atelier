---
id: "responsive-blocks-2026-12-14"
status: "todo"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-14T07:05:15.000Z"
modified: "2026-12-14T07:05:15.000Z"
labels: ["responsive"]
order: 57
---

# Bundled blocks use responsive settings

Covers: FR-RESP (new), FR-LIB-01.

Move the bundled blocks' style fields (alignment, text size, columns per row, image height) to responsive values, keeping existing data working: a plain stored value reads as the desktop value.

## Acceptance

- [ ] Each bundled block with a style field exposes it as responsive, and pages saved before the change render the same.
