---
id: "performance-scale-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m9", "performance"]
order: 50
---

# Performance and scale measurements

Covers: NFR-01, NFR-04.

Measure NFR-01 on the reference machine. Seed 1,000 pages × 40 sections × 3 locales and time list load, editor open and sitemap. Numbers into `PROGRESS.md`.

## Acceptance

- [ ] NFR-01 Performance (editor): the preview updates within 1 s of the user pausing typing, for a 12-section page, on a 2021 M1 MacBook (16 GB) running `next dev` with SQLite. Server render of that page for the preview under 300 ms in a production build.
- [ ] NFR-04 Scale: 1,000 pages with 40 sections each across 3 locales without the admin list, the editor or the sitemap degrading past the NFR-01 and NFR-02 targets. Sitemap generation for 3,000 URLs under 2 s.

> [!note]
> Milestone M9: admin language, quality bars and release. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
