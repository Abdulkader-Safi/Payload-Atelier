---
id: "preview-timing-ci-2026-12-14"
status: "todo"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-14T07:29:12.000Z"
modified: "2026-12-14T07:29:12.000Z"
labels: ["ci", "preview"]
order: 58
---

# Time the preview against a production build in CI

Covers: NFR-01.

In 1 of 5 CI runs on 2026-12-14, the first timed preview edit took about 1.5 s. A request log on CI showed the save and the refreshed page data arriving on time (about 730 ms); the extra 800 ms was spent in the preview iframe after the data arrived, most likely `next dev` compiling a script on first use. Local runs take about 800 ms per edit.

Run the timed test in CI against `next build` plus `next start`, which has no on-demand compiling, and bring its limit back to 1 s there. Log every request from the iframe (scripts included) if a slow edit still shows up.

## Acceptance

- [ ] NFR-01: the timed preview test passes at 1 s on CI against a production build, ten runs in a row.
