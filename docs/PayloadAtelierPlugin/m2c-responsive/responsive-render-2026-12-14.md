---
id: "responsive-render-2026-12-14"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-14T07:05:15.000Z"
modified: "2026-12-14T08:39:31.000Z"
labels: ["responsive"]
order: 54
---

# Store and render per-device values

Covers: FR-RESP (new), FR-BLOCK-05.

A responsive style value is stored as `{ desktop, tablet?, mobile? }` inside the section (never localized, works on every adapter). The renderer turns it into CSS with media queries at the configured widths, scoped to the section's id, so public pages still ship no plugin JavaScript. Blocks read the resolved desktop value as before; a helper lets a block's own fields opt in.

## Acceptance

- [x] A section with desktop padding 64 and mobile padding 16 renders 64 px at 1280 px and 16 px at 390 px, on the public page and in the preview.
- [x] A tablet value applies at 820 px and at 390 px when mobile has no value of its own.

## Done

Built: `src/lib/responsive.ts`. `responsiveField(field)` stores a field as `{ desktop, tablet, mobile }` (only desktop keeps a default), and `deviceValues` reads a plain stored value as desktop. `sectionCss` writes the desktop rules, then `@media (max-width: tablet)` and `@media (max-width: mobile)` blocks, scoped to `[data-atelier-block="{id}"]`, and strips characters that could close the element. Both shared controls (`padding`, `background`) are responsive. `sharedProps` now returns the section CSS instead of an inline style: shared controls become `padding-block` and `background-color`, a block's own responsive fields become `--atelier-{name}`. `RenderBlocks` renders one `<style>` per section beside it, the same on the public page and in the preview. `responsive.breakpoints` (default tablet 1024, mobile 767) is validated at startup, and `responsiveField` is exported.

Tests: `src/lib/responsive.test.ts` (4), the shared control unit test, a render test for the media queries and custom properties, and `dev/e2e/responsive.e2e.spec.ts`: computed padding at 1280, 820 and 390 px on the public page (desktop cascading, tablet override, mobile override), and in the preview through the width switcher.

Note: an existing local database asks about the `padding` and `background` column changes on the next `pnpm dev`; the plugin is unreleased, so no migration ships.
