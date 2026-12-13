---
id: "spike-versions-2026-12-13"
status: "done"
priority: "critical"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T11:47:04.000Z"
labels: ["m0", "spike", "database"]
order: 4
---

# Spike: autosave versions and maxPerDoc

Confirm that Payload autosave keeps one draft version row per document under repeated 500 ms saves, and check how `maxPerDoc` counts draft and published versions.

- [x] Row count after 100 autosaves recorded
- [x] How `maxPerDoc` counts recorded in `PROGRESS.md`

> [!warning] Fallback
> An `afterChange` hook that prunes draft-only versions so `revisions.keep` means published revisions.

> [!note]
> Throwaway spike in `dev/`, not shipped code. Exit criteria in `docs/spec/06-build-spec.md`, section 8, M0.

## Done

Passed, same on all three adapters. 100 autosaves leave 2 rows (create plus one autosave row updated in place). `maxPerDoc: 20` caps drafts and published together: 30 publish-and-edit cycles leave 10 of each. No pruning hook needed.

> [!faq]- Open for M3
> `revisions.keep: 20` keeps only 10 publishes when every publish follows an edit. Document it, or use `maxPerDoc = keep * 2`? Asked in `PROGRESS.md`.
