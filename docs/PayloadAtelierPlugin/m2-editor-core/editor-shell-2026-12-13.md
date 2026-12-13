---
id: "editor-shell-2026-12-13"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T16:27:03.000Z"
labels: ["m2", "editor"]
order: 12
---

# Editor view shell and Edit page button

Covers: FR-EDIT-01, FR-EDIT-18.

Custom admin view at `/admin/atelier/:collection/:id` in Payload's theme, no nav chrome, opened from an Edit page button on the page's edit screen. Message with a settings link below 1024 px. All undocumented `@payloadcms/ui` imports go in `src/admin/payload-ui.ts`.

## Acceptance

- [x] FR-EDIT-01 [Must]: Lina opens a full-screen editor from a page's admin screen. It runs inside the Payload admin (same login, same theme in light or dark mode), without the admin's nav chrome. Check: the Edit page button opens the editor at its own admin URL, and the browser back button returns to the page.
- [x] FR-EDIT-18 [Must]: Below 1024 px viewport width, the editor shows a "use a larger screen" message with a link to page settings. Check: at 900 px the message shows and the settings link works.

> [!note]
> Milestone M2: editor core. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: `AtelierEditorView` registered as a root admin view at `/admin/atelier/:collection/:id`, so no nav is drawn, and `EditorShell` styled with Payload's theme variables. The `EditPageButton` sits in `beforeDocumentControls` on the pages edit screen. Logged out, the view redirects to login; a wrong collection or id gives 404. Below 1024 px a CSS media query swaps the editor for the "Use a larger screen" message with a settings link.

Tests: `dev/e2e/editor.e2e.spec.ts` (button opens the editor, Back returns, 900 px message and link).

Also: `pnpm dev:generate-importmap` now goes through `scripts/payload-generate.mjs` (renamed from `generate-types.mjs`), since that generator never exits either.
