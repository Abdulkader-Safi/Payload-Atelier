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

## Measurements

None yet.
