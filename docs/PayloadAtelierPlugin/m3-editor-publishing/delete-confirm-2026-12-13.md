---
id: "delete-confirm-2026-12-13"
status: "done"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T08:57:23.000Z"
labels: ["m3", "editor"]
order: 19
---

# Delete a section with confirmation

Covers: FR-EDIT-14.

Confirm before delete. Undo right after restores the section in place.

## Acceptance

- [x] FR-EDIT-14 [Must]: Lina deletes a section after a confirmation. Undo brings it back. Check: delete asks first; Ctrl/Cmd+Z right after restores it in place.

> [!note]
> Milestone M3: editor complete and publishing. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: Delete in each section's menu, after the browser's own confirm ("Delete \"Second\"? You can undo this."). Focus moves to the next row, or the previous one for the last row. Deleting the open row closes its settings.

Tests: `dev/e2e/history.e2e.spec.ts`: dismissing keeps the section, accepting deletes it and saves, Ctrl/Cmd+Z puts it back in place and saves, Shift+Ctrl/Cmd+Z deletes it again.
