---
id: "spike-editor-form-2026-12-13"
status: "done"
priority: "critical"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T11:18:35.000Z"
labels: ["m0", "spike", "editor"]
order: 1
---

# Spike: editor form in a custom admin view

Register a full-screen admin view. Render one block row's Payload fields with `Form` and `RenderFields` from `@payloadcms/ui`: a text field, a localized array, an upload and a rich text. Switch locale and save as a draft.

This is the top risk: no official Payload v3 example does it.

- [x] All four field types edit and save in two locales
- [x] Result and code notes written to `PROGRESS.md`

> [!warning] Fallback
> Mount Payload's native document form for the selected row in the sidebar and cut the editor around it. If this fallback is needed, stop. Tell Safi, because it changes the editor design.

> [!note]
> Throwaway spike in `dev/`, not shipped code. Exit criteria in `docs/spec/06-build-spec.md`, section 8, M0.

## Done

Passed. `/admin/spike-editor/:id` renders block row 0 with `Form` and `RenderFields` and saves drafts in `en` and `ar`. Text, localized array, upload and Lexical rich text all round-trip; `dev/spike/e2e.spec.ts` is green 3 of 3. No fallback, so the editor design stands.

Three things M2 must copy, detailed in `PROGRESS.md`: a `Form` `onChange` that calls `getFormState`, real `docPermissions` (otherwise Lexical is read-only), and loading the draft with `fallbackLocale: false`.
