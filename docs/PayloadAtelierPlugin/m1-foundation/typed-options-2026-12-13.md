---
id: "typed-options-2026-12-13"
status: "backlog"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m1", "api"]
order: 2
---

# Typed plugin options and the enabled flag

Covers: FR-INSTALL-04, FR-INSTALL-05.

`atelier(options)` with every option typed and defaulted (`src/options.ts`). `enabled: false` keeps collections and fields but removes admin views and public routes.

## Acceptance

- [ ] FR-INSTALL-04 [Must]: All plugin options are typed, so Karim gets autocomplete and type errors for blocks, page types, layouts, tokens, menu locations, sitemap sources and access overrides. Check: `tsc` fails on an unknown option. It also fails on a wrong type.
- [ ] FR-INSTALL-05 [Must]: Disabling the plugin (`enabled: false`) keeps its collections and fields in the schema, so data and migrations survive, while removing its admin views and public routes. Check: toggling `enabled` off and on loses no page data and generates no new migration.

> [!note]
> Milestone M1: foundation and public rendering. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
