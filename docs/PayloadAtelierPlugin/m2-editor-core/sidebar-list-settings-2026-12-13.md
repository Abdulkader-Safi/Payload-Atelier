---
id: "sidebar-list-settings-2026-12-13"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T16:30:32.000Z"
labels: ["m2", "editor"]
order: 14
---

# Sidebar list and settings modes

Covers: FR-EDIT-02, FR-BLOCK-09.

Section rows labelled by the block's `labelField`. Selecting a row swaps to its Payload form (from the M0 editor-form spike); Back returns with the row focused.

## Acceptance

- [x] FR-EDIT-02 [Must]: The editor has one sidebar that lists sections, and a live preview beside it. Selecting a section swaps the sidebar to that section's settings form, with a back control. Check: clicking a section row shows its fields; Back returns to the list with the same row focused.
- [x] FR-BLOCK-09 [Must]: The editor labels each section by a field the block names as its label (usually its heading), falling back to the block's label. Check: a hero with heading "We build for the Gulf" shows that text in the section list, not "Hero" or "Block 4".

> [!note]
> Milestone M2: editor core. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: the view loads the draft in the editing locale (`fallbackLocale: false`) and hands the rows plus plain block metadata to `EditorClient`. A reducer in `src/admin/editorState.ts` holds the working copy, the selected row and the row to refocus. List mode shows one button per row, labelled by `rowLabel` (the `labelField` value, else the block label; unknown blocks show a disabled warning row). Settings mode builds a Payload form for that one row only, from the working copy through `getFormState` with `data`, and pushes every change back into the reducer. `src/admin/payload-ui.ts` now holds every `@payloadcms/ui` import.

Tests: `src/admin/editorState.test.ts` (7), and two tests in `dev/e2e/editor.e2e.spec.ts`: label from the hero heading, open, edit, Back with focus; rich text editable and Arabic opening empty rather than with English values.

Edits stay in memory until the autosave card.
