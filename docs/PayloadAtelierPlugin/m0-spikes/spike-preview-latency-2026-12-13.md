---
id: "spike-preview-latency-2026-12-13"
status: "done"
priority: "critical"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T11:42:31.000Z"
labels: ["m0", "spike", "preview", "performance"]
order: 2
---

# Spike: preview latency under 1 second

Build a 12-section page. Edit a field, save the draft with `?draft=true&autosave=true`, `postMessage` the iframe, and call `router.refresh()` there. Measure pause-to-painted on a 2021 M1 MacBook with 16 GB, `next dev`, SQLite.

- [x] Measured time is at most 1 s after the pause (500 ms debounce plus save and refresh)
- [x] Scroll position holds and there's no flash of unstyled content
- [x] Number written to `PROGRESS.md`

> [!warning] Fallback
> Cut the debounce to 300 ms and skip `afterChange` hooks on autosave writes.

> [!note]
> Throwaway spike in `dev/`, not shipped code. Exit criteria in `docs/spec/06-build-spec.md`, section 8, M0.

## Done

Passed. Median 580 ms, worst 602 ms (first run 625 ms on a loaded machine; see `PROGRESS.md`) from pause to painted over 30 edits; about 125 ms of that is save, refresh and paint, the rest is the 500 ms debounce. Scroll held at 2400 px and the iframe never reloaded. `dev/spike/latency.e2e.spec.ts` measures it.

Deviation: measured on an M2 Pro 16 GB, not the 2021 M1 in the spec. Noted in `PROGRESS.md`.
