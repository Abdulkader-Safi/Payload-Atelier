---
id: "hide-on-device-2026-12-14"
status: "todo"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-14T07:05:15.000Z"
modified: "2026-12-14T07:05:15.000Z"
labels: ["responsive"]
order: 56
---

# Hide a section per device

Covers: FR-RESP (new).

A per-device visibility toggle on every section. Hidden on a device means `display: none` at that width through the same generated CSS, separate from the existing Hide action, which removes the section everywhere. The editor preview dims it at that width instead of removing it, like hidden sections today.

## Acceptance

- [ ] A section hidden on mobile shows at 1280 px and 820 px and is absent at 390 px on the public page.
- [ ] The section list marks sections that are hidden on some devices.
