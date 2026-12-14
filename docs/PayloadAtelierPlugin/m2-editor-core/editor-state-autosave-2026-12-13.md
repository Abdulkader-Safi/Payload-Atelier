---
id: "editor-state-autosave-2026-12-13"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T05:38:45.000Z"
labels: ["m2", "editor", "publishing"]
order: 13
---

# Editor state, autosave queue and status badge

Covers: FR-EDIT-16, FR-EDIT-17.

Reducer holding the working copy. 500 ms debounced draft save, one in flight, one queued follow-up, retries at 1 s, 2 s, 4 s, then a warning. Save state and status badge (draft, published, unpublished changes) in the toolbar.

## Acceptance

- [x] FR-EDIT-16 [Must]: Every change autosaves the draft about 2 seconds after the last edit. The toolbar shows the save state (saving, saved, failed). Check: closing the tab 3 seconds after an edit and reopening shows the edit.
- [x] FR-EDIT-17 [Must]: The toolbar shows the page status (draft, published, published with unpublished changes) and a Publish button. Check: editing a published page changes the badge to "unpublished changes" until Publish.

> [!note]
> Milestone M2: editor core. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: `src/admin/saver.ts`, a React-free saver: 500 ms debounce, one save in flight, one queued follow-up with the newest data, retries at 1 s, 2 s and 4 s, then "Couldn't save" with a Retry button. Each change to the working copy sends `sections` as `PATCH ?draft=true&autosave=true&locale=xx`. The toolbar (`src/admin/Toolbar.tsx`) shows the save state, the status badge (Draft, Published, Unpublished changes) and Publish, which is disabled while a change is unsaved. The view works out the starting status from the live document and the latest version. Leaving with an unsaved change asks first.

The form sync compares values, so opening a row (or Strict Mode's second effect run) doesn't count as an edit.

Tests: `src/admin/saver.test.ts` (3, fake timers), plus two e2e tests: reopen after 3 s keeps the edit, and a published page shows "Unpublished changes" after an edit until Publish makes it live.

Found while testing: Payload remembers each user's admin locale, so the editor tests now open with `?locale=en`.
