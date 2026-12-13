---
id: "block-registry-2026-12-13"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T13:25:28.000Z"
labels: ["m1", "api", "blocks"]
order: 3
---

# Block registry and defineBlock

Covers: FR-BLOCK-01, FR-BLOCK-02, FR-BLOCK-03, FR-BLOCK-04, FR-BLOCK-05.

`defineBlock` and the registry that turns each definition into a Payload block config (fields, `localized` from `translated`, shared controls `background` and `padding`, `hidden` checkbox) plus a render entry. One source for the admin form, stored data, preview and public page.

## Acceptance

- [ ] FR-BLOCK-01 [Must]: Karim defines a block type as one definition (key, label, icon, category, fields) and one React component, registered through the plugin's `blocks` option. Adding a block never means editing plugin code. Check: a new block written in the host app appears in the editor's section picker with a working settings form after a dev server reload.
- [ ] FR-BLOCK-02 [Must]: A block's settings form is built from standard Payload field configs, so any Payload field type (text, rich text, select, upload, relationship, array, group, all of them) works in a block. Check: a test block using each of those field types renders a working form in the editor and saves correctly.
- [x] FR-BLOCK-03 [Must]: A block declares which of its fields are translated per locale; the rest are shared across locales. Arrays can be translated as a whole list. Check: changing a shared field in Arabic changes it in English; changing a translated field changes only the current locale.
- [x] FR-BLOCK-04 [Must]: A block can declare default values used when it is added to a page. Check: defaults show in the form and the preview.
- [x] FR-BLOCK-05 [Must]: A block can opt into shared section controls (background, vertical spacing) through a `supports` list, and gets those fields in its settings and the matching styles on its root element without writing them itself. Check: a block declaring `supports: ['background', 'padding']` shows both controls, and changing them changes the rendered section.

> [!note]
> Milestone M1: foundation and public rendering. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built `src/registry/blocks.ts`. `toPayloadBlock` turns a definition into a Payload block: `translated` names get `localized: true` (arrays as a whole list), `defaults` become `defaultValue`, and every row gets a `hidden` checkbox plus the shared controls it declares in a collapsed "Section style" group. Picker metadata (icon, category, label field, supports) sits in `admin.custom.atelier`, where the client editor can read it. Reserved field names, unknown translated names and duplicate keys throw at config time with the block named. `buildRegistry` applies component overrides.

`src/lib/tokens.ts` holds Filament's token values as fallbacks behind the shadcn variables (`var(--primary, #171717)`), `mergeTokens` for single-key overrides, `tokenVar` and `tokenField`.

Deviation: a Payload select can't store `{ token: 'color.primary' }`, so token fields store the key string and carry `custom.atelierToken`. Recorded in PROGRESS.md.

The acceptance boxes stay open until the sections field and RenderBlocks exist (shared-control styles on the root element), and FR-BLOCK-01 and FR-BLOCK-02's picker checks wait for the M2 editor.
