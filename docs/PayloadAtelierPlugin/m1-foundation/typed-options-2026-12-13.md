---
id: "typed-options-2026-12-13"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T13:23:37.000Z"
labels: ["m1", "api"]
order: 2
---

# Typed plugin options and the enabled flag

Covers: FR-INSTALL-04, FR-INSTALL-05.

`atelier(options)` with every option typed and defaulted (`src/options.ts`). `enabled: false` keeps collections and fields but removes admin views and public routes.

## Acceptance

- [x] FR-INSTALL-04 [Must]: All plugin options are typed, so Karim gets autocomplete and type errors for blocks, page types, layouts, tokens, menu locations, sitemap sources and access overrides. Check: `tsc` fails on an unknown option. It also fails on a wrong type.
- [x] FR-INSTALL-05 [Must]: Disabling the plugin (`enabled: false`) keeps its collections and fields in the schema, so data and migrations survive, while removing its admin views and public routes. Check: toggling `enabled` off and on loses no page data and generates no new migration.

> [!note]
> Milestone M1: foundation and public rendering. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built `src/options.ts`: every option typed (blocks, page types, layouts, tokens, menus, sitemap sources, access, preview, revisions, raw HTML, overrides), plus `defineBlock`, `definePageType` and `defineLayout`. `resolveOptions` fills the defaults: slug `atelier-pages`, media `media`, 20 revisions, 24-hour preview links, widths 1280, 820 and 390. The plugin stores the result in `config.custom.atelier`, which Payload keeps server-side, and `getAtelier(config)` reads it back.

`src/options.test.ts` holds `@ts-expect-error` cases for an unknown option, a wrong type, a block without a component and an unknown shared control. The new `pnpm typecheck` script fails if any of them stops being an error.

FR-INSTALL-05 lands with the pages collection: the `enabled` flag is stored now, and the collection is added either way.
