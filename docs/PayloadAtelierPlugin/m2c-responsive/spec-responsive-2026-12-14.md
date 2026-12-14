---
id: "spec-responsive-2026-12-14"
status: "todo"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-14T07:05:15.000Z"
modified: "2026-12-14T07:05:15.000Z"
labels: ["responsive"]
order: 53
---

# Spec change: per-device style settings

Covers: spec 01 to 06 (new FR-RESP IDs).

Safi's request on 2026-12-14, modelled on Elementor; Filament Atelier doesn't have it, so this is designed fresh. Style settings get a value per device that cascades down: a desktop value applies to all three devices, a tablet value overrides tablet and mobile, a mobile value overrides mobile only. Text and images stay the same on every device. Scope: the shared controls (`padding`, `background`), plus alignment, text size, columns per row, image height, and hide on device. Breakpoints come from `preview.widths`. Add FR-RESP requirements to 03, the storage and CSS decision to 04, the field shape to 05, dated Changes notes, and regenerate 06 with this milestone after SEO and AIO.

## Acceptance

- [ ] 03, 04 and 05 carry the requirements and decisions with dated Changes notes.
- [ ] 06 is regenerated with this milestone after SEO and AIO, and the coverage check passes.
