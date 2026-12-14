---
id: "ai-crawlers-2026-12-14"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-14T06:34:31.000Z"
modified: "2026-12-14T08:12:23.000Z"
labels: ["seo-aio"]
order: 24
---

# AI crawler controls

Covers: FR-AIO (new).

A site setting allows or blocks AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended and others) through robots.txt rules, plus a per-page opt-out that keeps a page out of llms.txt and the Markdown copies. Check the current crawler user-agent names before building.

## Acceptance

- [x] Blocking AI crawlers adds a Disallow group for each listed user agent to robots.txt.
- [x] A page opted out is missing from llms.txt and its Markdown copy is a 404.

## Done

Built so far: `src/lib/aiCrawlers.ts`, the table of 14 crawler tokens (training bots, AI-search bots, user fetchers, plus the Google-Extended and Applebot-Extended opt-out tokens), checked against current lists on 2026-12-14. Hosts extend it with `options.aiCrawlers`. Site details has a new "AI search" tab: allow all, or block chosen crawlers. `atelierRobots` adds one `Disallow: /` group per blocked token. Pages have `seo.aiExclude` ("Keep out of AI tools").

Tests: `src/lib/aiCrawlers.test.ts` (2), and `dev/e2e/seo.e2e.spec.ts` (blocking GPTBot and ClaudeBot through the Site details API changes robots.txt, and allowing again removes them). Still to come: the opt-out in llms.txt and the Markdown copies, with those cards.

## Done

Also done: `seo.aiExclude` leaves a page out of llms.txt and makes its `/md` copy a 404, with no Markdown link in its head. Tests: the llms.txt and `/md` tests in `dev/e2e/seo.e2e.spec.ts`.
