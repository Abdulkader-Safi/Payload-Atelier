---
id: "spike-preview-latency-2026-12-13"
status: "todo"
priority: "critical"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m0", "spike", "preview", "performance"]
order: 2
---

# Spike: preview latency under 1 second

Build a 12-section page. Edit a field, save the draft with `?draft=true&autosave=true`, `postMessage` the iframe, and call `router.refresh()` there. Measure pause-to-painted on a 2021 M1 MacBook with 16 GB, `next dev`, SQLite.

- [ ] Measured time is at most 1 s after the pause (500 ms debounce plus save and refresh)
- [ ] Scroll position holds and there's no flash of unstyled content
- [ ] Number written to `PROGRESS.md`

> [!warning] Fallback
> Cut the debounce to 300 ms and skip `afterChange` hooks on autosave writes.

> [!note]
> Throwaway spike in `dev/`, not shipped code. Exit criteria in `docs/spec/06-build-spec.md`, section 8, M0.
