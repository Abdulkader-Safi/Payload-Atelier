---
id: "block-overrides-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m5", "blocks", "api"]
order: 31
---

# Override bundled block components

Covers: FR-LIB-02.

`overrides` option replacing any bundled block's component while keeping its stored data.

## Acceptance

- [ ] FR-LIB-02 [Must]: Bundled block components are styled with Tailwind utility classes and design token variables, and Karim can override any bundled block's component without forking the plugin. Check: passing a replacement component for `hero` renders the replacement everywhere, and the stored data still loads.

> [!note]
> Milestone M5: block library. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
