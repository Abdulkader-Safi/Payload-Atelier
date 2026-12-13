---
id: "editor-state-autosave-2026-12-13"
status: "backlog"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m2", "editor", "publishing"]
order: 13
---

# Editor state, autosave queue and status badge

Covers: FR-EDIT-16, FR-EDIT-17.

Reducer holding the working copy. 500 ms debounced draft save, one in flight, one queued follow-up, retries at 1 s, 2 s, 4 s, then a warning. Save state and status badge (draft, published, unpublished changes) in the toolbar.

## Acceptance

- [ ] FR-EDIT-16 [Must]: Every change autosaves the draft about 2 seconds after the last edit. The toolbar shows the save state (saving, saved, failed). Check: closing the tab 3 seconds after an edit and reopening shows the edit.
- [ ] FR-EDIT-17 [Must]: The toolbar shows the page status (draft, published, published with unpublished changes) and a Publish button. Check: editing a published page changes the badge to "unpublished changes" until Publish.

> [!note]
> Milestone M2: editor core. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
