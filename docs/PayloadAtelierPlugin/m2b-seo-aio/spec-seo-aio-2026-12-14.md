---
id: "spec-seo-aio-2026-12-14"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-14T06:34:31.000Z"
modified: "2026-12-14T07:38:27.000Z"
labels: ["seo-aio"]
order: 21
---

# Spec change: SEO and AIO milestone

Covers: spec 01 to 06 (new FR-AIO IDs).

Safi's call on 2026-12-14: SEO, JSON-LD and AIO become the milestone after M2, before menus and the block library. Add FR-AIO requirements to 03 for llms.txt, AI crawler controls, a per-page AI summary and a Markdown copy of each page; the two-tab settings screen to 05; dated Changes notes in each stage; regenerate 06 with the reordered milestones.

## Acceptance

- [x] 03, 04 and 05 carry the new requirements and decisions with dated Changes notes.
- [x] 06 is regenerated: the new milestone sits after M2 and lists every FR it builds, and the coverage check passes.

## Done

Spec: FR-AIO-01 to FR-AIO-03 (Must) and FR-AIO-04 (Should) in 03; FR-SEO-01 now two tabs; AIO decision in 04 (llms.txt and `/md` route files, crawler table in `src/lib/aiCrawlers.ts`); fields and exports in 05; 06 regenerated with M2b after M2, M7 cut to redirects, M8 folded into M2b, Site details moved from M4. Coverage check: 89 Musts, all covered.

Deviation from the card: Markdown copies live at `/md/{path}` instead of `{path}.md`, because a static `md` segment works beside the catch-all without a host rewrite.
