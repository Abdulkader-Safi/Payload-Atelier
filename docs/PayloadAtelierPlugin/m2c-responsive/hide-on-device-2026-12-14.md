---
id: "hide-on-device-2026-12-14"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-14T07:05:15.000Z"
modified: "2026-12-14T08:41:22.000Z"
labels: ["responsive"]
order: 56
---

# Hide a section per device

Covers: FR-RESP (new).

A per-device visibility toggle on every section. Hidden on a device means `display: none` at that width through the same generated CSS, separate from the existing Hide action, which removes the section everywhere. The editor preview dims it at that width instead of removing it, like hidden sections today.

## Acceptance

- [x] A section hidden on mobile shows at 1280 px and 820 px and is absent at 390 px on the public page.
- [x] The section list marks sections that are hidden on some devices.

## Done

Built: every section has `hideOn` (select, many: desktop, tablet, mobile) beside `hidden`. `sectionCss` hides in exact width ranges (desktop above the tablet breakpoint, tablet between the two, mobile up to the mobile breakpoint), so hiding never cascades to smaller devices. The preview passes `opacity:.35` instead of `display:none`, so a hidden section stays clickable, like Hide. The section list says "Hidden on mobile" (or "desktop and mobile").

Tests: two unit tests for the ranges and the editor dimming, and `dev/e2e/responsive.e2e.spec.ts`: a section hidden on mobile is visible at 1280 and 820 px and hidden at 390 px on the public page; the editor list marks it, and the preview dims it at Mobile and not at Desktop.
