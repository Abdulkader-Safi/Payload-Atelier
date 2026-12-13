---
id: "block-registry-2026-12-13"
status: "backlog"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m1", "api", "blocks"]
order: 3
---

# Block registry and defineBlock

Covers: FR-BLOCK-01, FR-BLOCK-02, FR-BLOCK-03, FR-BLOCK-04, FR-BLOCK-05.

`defineBlock` and the registry that turns each definition into a Payload block config (fields, `localized` from `translated`, shared controls `background` and `padding`, `hidden` checkbox) plus a render entry. One source for the admin form, stored data, preview and public page.

## Acceptance

- [ ] FR-BLOCK-01 [Must]: Karim defines a block type as one definition (key, label, icon, category, fields) and one React component, registered through the plugin's `blocks` option. Adding a block never means editing plugin code. Check: a new block written in the host app appears in the editor's section picker with a working settings form after a dev server reload.
- [ ] FR-BLOCK-02 [Must]: A block's settings form is built from standard Payload field configs, so any Payload field type (text, rich text, select, upload, relationship, array, group, all of them) works in a block. Check: a test block using each of those field types renders a working form in the editor and saves correctly.
- [ ] FR-BLOCK-03 [Must]: A block declares which of its fields are translated per locale; the rest are shared across locales. Arrays can be translated as a whole list. Check: changing a shared field in Arabic changes it in English; changing a translated field changes only the current locale.
- [ ] FR-BLOCK-04 [Must]: A block can declare default values used when it is added to a page. Check: defaults show in the form and the preview.
- [ ] FR-BLOCK-05 [Must]: A block can opt into shared section controls (background, vertical spacing) through a `supports` list, and gets those fields in its settings and the matching styles on its root element without writing them itself. Check: a block declaring `supports: ['background', 'padding']` shows both controls, and changing them changes the rendered section.

> [!note]
> Milestone M1: foundation and public rendering. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
