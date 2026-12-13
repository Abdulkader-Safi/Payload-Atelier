---
id: "raw-html-block-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m5", "blocks", "security"]
order: 34
---

# Raw HTML block, opt-in

Covers: FR-LIB-05.

Off unless `rawHtml.enabled`. Field-level access from `rawHtml.access`.

## Acceptance

- [ ] FR-LIB-05 [Must]: The raw HTML block is off by default. Karim turns it on in plugin options, and can limit it to users matching an access function. Check: with the option off, the block is absent from the picker; with it on and limited to admins, Lina's account can't add or edit it.

> [!note]
> Milestone M5: block library. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
