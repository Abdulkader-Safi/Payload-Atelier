# Progress

Build status against `docs/spec/06-build-spec.md`. Cards live in `docs/PayloadAtelierPlugin/`.

## Milestones

| Milestone | Status |
|-----------|--------|
| M0: de-risk | in progress |
| M1 to M9 | not started |

## Deviations from the spec

- 2026-12-13: the M1 card "Scaffold the plugin from the Payload plugin template" was done first, before the M0 spikes, because the spikes run in `dev/`. Scaffolded with `create-payload-app@3.96.0 -t plugin`.
- 2026-12-13: the template pins `next` 16.4.6, React 19.2.9, Vitest 4.0.18 and Playwright 1.63.0. The spec named Vitest 5.1.2 and Playwright 1.66.0 as current; staying on the template's pins until something needs newer.
- 2026-12-13: pnpm 12 approves build scripts through `allowBuilds` in `pnpm-workspace.yaml`, not the template's `pnpm.onlyBuiltDependencies` in `package.json`.
- 2026-12-13: `eslint.config.js` now applies its `defaultESLintIgnores` list; the template defined it but never used it, so `pnpm lint` crawled `.next/` for minutes. Now 8 s.
- 2026-12-13: Vitest includes only `dev/**/int.spec.ts` and `src/**/*.test.ts`; the template also collected the Playwright spec.

## M0 spike results

### Spike 1: editor form in a custom view (passed, 2026-12-13)

A full-screen admin view at `/admin/spike-editor/:id` renders block row 0 of a `spike-pages` doc with `Form` and `RenderFields` from `@payloadcms/ui`, and saves drafts through `PATCH /api/spike-pages/:id?draft=true&autosave=true&locale=xx`. Text, a localized array, an upload and Lexical rich text all edit and save in `en` and `ar`. Proof: `dev/spike/e2e.spec.ts`, 3 of 3 serial runs green. No fallback needed, so the editor design stands.

What it took, for M2:

- The server half calls `buildFormState` (from `@payloadcms/ui/utilities/buildFormState`) with the draft doc as `data`, `renderAllFields: true` and `schemaPath` set to the collection slug. It doesn't fetch the doc itself.
- `Form` needs an `onChange` that calls `useServerFunctions().getFormState`, the same round trip Payload's edit view makes. Without it, "Add item" adds a row to local state and nothing renders.
- `docPermissions` must be passed to both calls. With `undefined`, server-rendered fields (Lexical) come back read-only.
- `RenderFields` takes `parentPath: 'sections.0'` and `parentSchemaPath: 'spike-pages.sections.spike'`; field ids come out as `field-sections__0__heading`.
- Load the draft with `fallbackLocale: false`, or the Arabic form opens holding the English values and saving copies them into Arabic.
- Undocumented imports used: `Form`, `FormSubmit`, `RenderFields`, `useConfig`, `useServerFunctions`, and `buildFormState`. These go in `src/admin/payload-ui.ts` in M2.

## Measurements

None yet.
