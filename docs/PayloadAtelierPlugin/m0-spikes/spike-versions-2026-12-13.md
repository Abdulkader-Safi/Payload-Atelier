---
id: "spike-versions-2026-12-13"
status: "todo"
priority: "critical"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m0", "spike", "database"]
order: 4
---

# Spike: autosave versions and maxPerDoc

Confirm that Payload autosave keeps one draft version row per document under repeated 500 ms saves, and check how `maxPerDoc` counts draft and published versions.

- [ ] Row count after 100 autosaves recorded
- [ ] How `maxPerDoc` counts recorded in `PROGRESS.md`

> [!warning] Fallback
> An `afterChange` hook that prunes draft-only versions so `revisions.keep` means published revisions.

> [!note]
> Throwaway spike in `dev/`, not shipped code. Exit criteria in `docs/spec/06-build-spec.md`, section 8, M0.
