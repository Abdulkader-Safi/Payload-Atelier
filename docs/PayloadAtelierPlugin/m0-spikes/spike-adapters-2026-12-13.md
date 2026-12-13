---
id: "spike-adapters-2026-12-13"
status: "done"
priority: "critical"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T11:45:14.000Z"
labels: ["m0", "spike", "database"]
order: 3
---

# Spike: per-locale slugs and localized fields on every adapter

On Postgres, SQLite and MongoDB, confirm that a localized slug field is unique per locale, and that localized fields inside a non-localized blocks field save and read per locale with fallback to the default locale.

- [x] Passes on Postgres
- [x] Passes on SQLite
- [x] Passes on MongoDB
- [x] Result written to `PROGRESS.md`

> [!warning] Fallback
> A `beforeValidate` uniqueness check by query.

> [!note]
> Throwaway spike in `dev/`, not shipped code. Exit criteria in `docs/spec/06-build-spec.md`, section 8, M0.

## Done

Passed on SQLite, Postgres 17 and in-memory MongoDB (`dev/spike/int.spec.ts`). `unique: true` on a localized slug is unique per locale on all three, and empty values don't collide. Localized fields inside the non-localized blocks field save per locale, keep one row order, and fall back to English. No fallback needed.

Also changed: Vitest gets its own fresh `dev/test.db` and runs files serially, because sharing the dev database with `pnpm dev` broke schema pushes.
