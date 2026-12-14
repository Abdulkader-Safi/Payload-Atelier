---
id: "spec-responsive-2026-12-14"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-14T07:05:15.000Z"
modified: "2026-12-14T08:19:17.000Z"
labels: ["responsive"]
order: 53
---

# Spec change: per-device style settings

Covers: spec 01 to 06 (new FR-RESP IDs).

Safi's request on 2026-12-14, modelled on Elementor; Filament Atelier doesn't have it, so this is designed fresh. Style settings get a value per device that cascades down: a desktop value applies to all three devices, a tablet value overrides tablet and mobile, a mobile value overrides mobile only. Text and images stay the same on every device. Scope: the shared controls (`padding`, `background`), plus alignment, text size, columns per row, image height, and hide on device. Breakpoints come from `preview.widths`. Add FR-RESP requirements to 03, the storage and CSS decision to 04, the field shape to 05, dated Changes notes, and regenerate 06 with this milestone after SEO and AIO.

## Acceptance

- [x] 03, 04 and 05 carry the requirements and decisions with dated Changes notes.
- [x] 06 is regenerated with this milestone after SEO and AIO, and the coverage check passes.

## Done

Done: 03 has FR-RESP-01 to FR-RESP-05 (cascade, breakpoints and CSS, the device-aware editor, hide on device, the block author helper) and two out-of-scope lines (free sizes, per-device content). 04 has the "Responsive style settings" decision: a `{ desktop, tablet, mobile }` group in the row, one scoped `<style>` per section with media queries, custom properties for block fields, with Tailwind classes, container queries and separate fields considered and dropped. 05 has `hideOn`, the responsive shared controls, `responsive.breakpoints` and `responsiveField`. 06 has M2c after M2b, five new checkboxes, and 94 Must requirements; the coverage check passes.

Change from this card's first plan: breakpoints come from a `responsive.breakpoints` option (default 1024 and 767, as in Elementor) instead of the preview widths, so a 1024 px laptop is not styled as a tablet. The default preview widths fall one in each band.
