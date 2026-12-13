---
id: "contact-form-block-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m5", "blocks"]
order: 33
---

# Contact form block through form-builder

Covers: FR-LIB-04.

Registered only when form-builder's `forms` collection exists. Test both plugin orders.

## Acceptance

- [ ] FR-LIB-04 [Must]: The contact form block renders a form built with the official `@payloadcms/plugin-form-builder`. Submissions, confirmation emails and the submissions list come from that plugin. The block appears in the picker only when that plugin is installed. Check: with form-builder installed, a form picked in the block submits, and the submission shows in Payload's form submissions list. Without form-builder, the block is absent and nothing errors.

> [!note]
> Milestone M5: block library. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
