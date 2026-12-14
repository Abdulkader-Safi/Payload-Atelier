---
id: "width-locale-switchers-2026-12-13"
status: "in-progress"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T06:33:52.000Z"
labels: ["m2", "editor", "i18n"]
order: 18
---

# Width and locale switchers

Covers: FR-EDIT-06, FR-EDIT-07.

Fixed preview widths from `preview.widths`, remembered in `localStorage`. Locale switcher hidden for one locale; form and preview follow it.

## Acceptance

- [ ] FR-EDIT-06 [Must]: Lina switches the preview between fixed device widths (desktop, 820 px tablet, 390 px mobile), which Karim can change in options. Check: mobile is 390 px. Always.
- [ ] FR-EDIT-07 [Must]: Lina switches the editing locale from the toolbar. The preview and the translated fields follow it. The switcher hides when the site has one locale. Check: switching to Arabic shows Arabic values in the form and a right-to-left preview.

> [!note]
> Milestone M2: editor core. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
