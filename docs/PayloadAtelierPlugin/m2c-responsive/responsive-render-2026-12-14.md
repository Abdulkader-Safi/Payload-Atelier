---
id: "responsive-render-2026-12-14"
status: "todo"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-14T07:05:15.000Z"
modified: "2026-12-14T07:05:15.000Z"
labels: ["responsive"]
order: 54
---

# Store and render per-device values

Covers: FR-RESP (new), FR-BLOCK-05.

A responsive style value is stored as `{ desktop, tablet?, mobile? }` inside the section (never localized, works on every adapter). The renderer turns it into CSS with media queries at the configured widths, scoped to the section's id, so public pages still ship no plugin JavaScript. Blocks read the resolved desktop value as before; a helper lets a block's own fields opt in.

## Acceptance

- [ ] A section with desktop padding 64 and mobile padding 16 renders 64 px at 1280 px and 16 px at 390 px, on the public page and in the preview.
- [ ] A tablet value applies at 820 px and at 390 px when mobile has no value of its own.
