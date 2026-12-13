---
id: "editor-shell-2026-12-13"
status: "backlog"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m2", "editor"]
order: 12
---

# Editor view shell and Edit page button

Covers: FR-EDIT-01, FR-EDIT-18.

Custom admin view at `/admin/atelier/:collection/:id` in Payload's theme, no nav chrome, opened from an Edit page button on the page's edit screen. Message with a settings link below 1024 px. All undocumented `@payloadcms/ui` imports go in `src/admin/payload-ui.ts`.

## Acceptance

- [ ] FR-EDIT-01 [Must]: Lina opens a full-screen editor from a page's admin screen. It runs inside the Payload admin (same login, same theme in light or dark mode), without the admin's nav chrome. Check: the Edit page button opens the editor at its own admin URL, and the browser back button returns to the page.
- [ ] FR-EDIT-18 [Must]: Below 1024 px viewport width, the editor shows a "use a larger screen" message with a link to page settings. Check: at 900 px the message shows and the settings link works.

> [!note]
> Milestone M2: editor core. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
