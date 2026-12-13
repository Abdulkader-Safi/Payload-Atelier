---
id: "spike-adapters-2026-12-13"
status: "todo"
priority: "critical"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m0", "spike", "database"]
order: 3
---

# Spike: per-locale slugs and localized fields on every adapter

On Postgres, SQLite and MongoDB, confirm that a localized slug field is unique per locale, and that localized fields inside a non-localized blocks field save and read per locale with fallback to the default locale.

- [ ] Passes on Postgres
- [ ] Passes on SQLite
- [ ] Passes on MongoDB
- [ ] Result written to `PROGRESS.md`

> [!warning] Fallback
> A `beforeValidate` uniqueness check by query.

> [!note]
> Throwaway spike in `dev/`, not shipped code. Exit criteria in `docs/spec/06-build-spec.md`, section 8, M0.
