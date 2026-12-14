---
id: "ai-summary-2026-12-14"
status: "in-progress"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-14T06:34:31.000Z"
modified: "2026-12-14T07:55:18.000Z"
labels: ["seo-aio"]
order: 25
---

# AI summary per page

Covers: FR-AIO (new).

A short per-locale summary on the SEO & AIO tab. Used by llms.txt, as the WebPage JSON-LD description, and as the meta description when that's empty.

## Acceptance

- [ ] The summary appears in llms.txt and in the page's JSON-LD.
- [x] With no meta description, the meta description falls back to the summary, then to nothing.

## Done

Built so far: `seo.aiSummary` (localized, 300 characters) in the SEO & AIO tab, and the meta description falls back to it. Test: `dev/e2e/seo.e2e.spec.ts` (the fallback, and an own meta description winning). Still to come: the summary in llms.txt and in the WebPage JSON-LD node, with those cards.
