---
id: "responsive-editor-2026-12-14"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-14T07:05:15.000Z"
modified: "2026-12-14T08:47:30.000Z"
labels: ["responsive"]
order: 55
---

# Device-aware fields in the editor

Covers: FR-RESP (new), FR-EDIT-06.

Responsive fields follow the toolbar's width switcher: on Desktop they edit the desktop value, on Tablet the tablet override, on Mobile the mobile override. Each responsive field shows a small device icon, shows the inherited value as a placeholder when there's no override, marks overridden fields, and has a reset that drops the override.

## Acceptance

- [x] Switching to Mobile and changing padding changes only the mobile value; Desktop and Tablet keep theirs.
- [x] Reset on Mobile brings back the inherited tablet or desktop value in the preview.

## Done

Built: `src/admin/ResponsiveField.tsx`, the Field component `responsiveField()` attaches to every responsive group. Inside the editor (`DeviceContext` from `src/admin/device.tsx`, set from the preview width by `deviceFor`) it renders one input, for the device the preview shows, with a device badge. With no value of its own the placeholder shows the inherited one, e.g. "Loose (from desktop)", taken from tablet first on mobile. A value set on tablet or mobile turns the badge green with "Set for mobile" and a Reset button that clears it. Outside the editor (the normal Payload edit view) it shows all three devices in a fieldset. The toolbar now names its widths by the same breakpoints instead of fixed numbers.

Deviation: the card asked for a device icon; the field shows a text badge ("Desktop", "Tablet", "Mobile"), which FR-RESP-03 allows ("shows which device it is editing") and reads better for screen readers.

Tests: `dev/e2e/responsive.e2e.spec.ts`: at Mobile, the field shows the inherited desktop value, choosing None saves only the mobile value (tablet stays empty) and the preview padding drops to 0; Reset clears it and the preview returns to the desktop padding. Full run: 116 integration tests and 45 e2e tests pass.
