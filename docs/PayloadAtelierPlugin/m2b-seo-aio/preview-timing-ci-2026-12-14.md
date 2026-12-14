---
id: "preview-timing-ci-2026-12-14"
status: "done"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-14T07:29:12.000Z"
modified: "2026-12-14T08:32:19.000Z"
labels: ["ci", "preview"]
order: 58
---

# Time the preview against a production build in CI

Covers: NFR-01.

In 1 of 5 CI runs on 2026-12-14, the first timed preview edit took about 1.5 s. A request log on CI showed the save and the refreshed page data arriving on time (about 730 ms); the extra 800 ms was spent in the preview iframe after the data arrived, most likely `next dev` compiling a script on first use. Local runs take about 800 ms per edit.

Run the timed test in CI against `next build` plus `next start`, which has no on-demand compiling, and bring its limit back to 1 s there. Log every request from the iframe (scripts included) if a slow edit still shows up.

## Acceptance

- [x] NFR-01: the timed preview test passes at 1 s on CI against a production build, ten runs in a row.

## Done

Built so far: `E2E_PROD=1` makes Playwright push the schema (`pnpm dev:push-schema`, since `next start` never pushes), build the dev app into `dev/.next-prod` (`NEXT_DIST_DIR`, so it never clashes with a running `next dev`) and serve it with `next start`. A new CI job, "Preview timing (production build)", runs the timed test ten times on SQLite with no retries, at 1 s. The dev-mode CI jobs still check that the preview follows typing but skip the 1 s assertion; local runs keep it.

Measured locally against the production build: 815 to 831 ms per edit over three runs. Waiting for the CI job to pass.

## Done

Done: the CI job "Preview timing (production build)" passed ten runs in a row at 1 s on 2026-12-14, with every edit between 795 and 801 ms (run 49244123832). The dev-mode CI jobs skip the 1 s assertion and still check that the preview follows typing.
