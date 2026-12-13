---
id: "content-blocks-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m5", "blocks"]
order: 30
---

# Remaining content blocks

Covers: FR-LIB-01, FR-LIB-07.

Features, logo wall, testimonials, CTA, FAQ, image, gallery. Filament keys in camelCase, Tailwind 4 with website template conventions, RTL-correct, required alt text.

## Acceptance

- [ ] FR-LIB-01 [Must]: The plugin ships 14 ready blocks, exported as `defaultBlocks`: hero, features, logo wall, testimonials, CTA, FAQ, rich text, image, gallery, collection, header, footer, contact form, raw HTML. Keys and field names match Filament Atelier where Payload allows. Check: each block can be added, edited in both locales and published. Each renders responsive markup. Each is correct in RTL.
- [ ] FR-LIB-07 [Must]: Bundled image fields require alt text, per locale when the image block is translated. Check: saving an image block with an empty alt in the default locale shows a validation error.

> [!note]
> Milestone M5: block library. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
