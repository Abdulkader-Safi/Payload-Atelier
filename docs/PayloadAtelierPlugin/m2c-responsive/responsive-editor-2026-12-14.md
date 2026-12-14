---
id: "responsive-editor-2026-12-14"
status: "todo"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-14T07:05:15.000Z"
modified: "2026-12-14T07:05:15.000Z"
labels: ["responsive"]
order: 55
---

# Device-aware fields in the editor

Covers: FR-RESP (new), FR-EDIT-06.

Responsive fields follow the toolbar's width switcher: on Desktop they edit the desktop value, on Tablet the tablet override, on Mobile the mobile override. Each responsive field shows a small device icon, shows the inherited value as a placeholder when there's no override, marks overridden fields, and has a reset that drops the override.

## Acceptance

- [ ] Switching to Mobile and changing padding changes only the mobile value; Desktop and Tablet keep theirs.
- [ ] Reset on Mobile brings back the inherited tablet or desktop value in the preview.
