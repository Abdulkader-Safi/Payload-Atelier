---
id: "shortcuts-2026-12-13"
status: "done"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T08:57:23.000Z"
labels: ["m3", "editor", "a11y"]
order: 21
---

# Keyboard shortcuts and the shortcuts list

Covers: FR-EDIT-19.

Undo, redo, save now, Escape back to the list. A shortcuts list from the toolbar.

## Acceptance

- [x] FR-EDIT-19 [Must]: Keyboard shortcuts: undo, redo, save now, and Escape to return from settings to the list. A shortcuts list is available from the toolbar. Check: each works. Each is listed.

> [!note]
> Milestone M3: editor complete and publishing. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: Ctrl/Cmd+Z undo, Shift+Ctrl/Cmd+Z (or Ctrl+Y) redo, Ctrl/Cmd+S saves now without waiting for the debounce, Escape goes back to the list. Inside a text field, select or combobox, Ctrl/Cmd+Z and Escape stay with the field. A "Shortcuts" menu in the toolbar lists all four; the Undo and Redo buttons carry `aria-keyshortcuts`. Keys pressed while focus is inside the preview iframe don't reach the editor.

Tests: `dev/e2e/history.e2e.spec.ts`: Ctrl/Cmd+S stores the draft within 3 s, Escape in the heading field keeps the settings open, Escape elsewhere returns to the list with focus on the row, and the list shows every shortcut.
