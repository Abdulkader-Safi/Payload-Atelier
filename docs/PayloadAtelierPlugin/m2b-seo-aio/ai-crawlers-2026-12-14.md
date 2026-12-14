---
id: "ai-crawlers-2026-12-14"
status: "todo"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-14T06:34:31.000Z"
modified: "2026-12-14T06:34:31.000Z"
labels: ["seo-aio"]
order: 24
---

# AI crawler controls

Covers: FR-AIO (new).

A site setting allows or blocks AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended and others) through robots.txt rules, plus a per-page opt-out that keeps a page out of llms.txt and the Markdown copies. Check the current crawler user-agent names before building.

## Acceptance

- [ ] Blocking AI crawlers adds a Disallow group for each listed user agent to robots.txt.
- [ ] A page opted out is missing from llms.txt and its Markdown copy is a 404.
