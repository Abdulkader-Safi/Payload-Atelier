---
id: "scaffold-plugin-2026-12-13"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T11:10:10.000Z"
labels: ["m1", "setup"]
order: 1
---

# Scaffold the plugin from the Payload plugin template

Covers: NFR-08, NFR-09.

Start from `payloadcms/plugin-template`: pnpm, plugin in `src/`, `dev/` Payload and Next app, SWC build, `tsc` for types, ESM only. Rename to `@binafold/payload-atelier`. Set up the package exports (`.`, `./client`, `./rsc`, `./next`, `./blocks`, `./tailwind.css`) and peer dependencies from the build spec stack table. Add Vitest and Playwright. Fill in the Commands section of `CLAUDE.md` once `package.json` exists.

## Acceptance

- [ ] NFR-08 Install footprint: no peer dependencies beyond Payload, Next.js and React already in the host; no build step for the consumer beyond their normal `next build`; no patching of host files other than the route file.
- [ ] NFR-09 Licensing: MIT, and every runtime dependency MIT-compatible.

> [!note]
> Milestone M1: foundation and public rendering. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Scaffolded with `create-payload-app@3.96.0 -t plugin`, renamed to `@binafold/payload-atelier` 0.0.0, demo code removed, `atelier()` is an empty skeleton with `enabled`. `dev/db.ts` picks SQLite, Postgres or MongoDB from `DATABASE_URL`; English and Arabic locales on. `pnpm build`, `pnpm lint` and `pnpm test:int --run` pass; the dev admin serves at `/admin`.

Done ahead of M1 because the M0 spikes need `dev/`. Package exports for `./next`, `./blocks` and `./tailwind.css` are left for the milestones that create them. Template fixes logged in `PROGRESS.md`.
