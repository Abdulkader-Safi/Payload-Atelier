---
id: "markdown-copy-2026-12-14"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-14T06:34:31.000Z"
modified: "2026-12-14T08:12:23.000Z"
labels: ["seo-aio"]
order: 26
---

# Markdown copy of each page

Covers: FR-AIO (new).

Each published page is also served as Markdown at `/md/{path}` (`/md/about`, `/md/ar/about`), built from the same block data: each block can export a `toMarkdown`, with a fallback that uses its label field and text fields. Linked from the page with `<link rel="alternate" type="text/markdown">`.

## Acceptance

- [x] /md/about returns the published page as Markdown with its headings and text, and drafts or opted-out pages give a 404.
- [x] Every bundled block has a Markdown form.

## Done

Built: `atelierMarkdown(config)` in `src/next/aio.ts`, exported from `/next`, served by the optional `app/(frontend)/md/[[...path]]/route.ts` (added to the dev app). It resolves the path like the public page (published only, the host read access, default-locale redirect kept under `/md`). It writes `# title`, the AI summary as a quote, then each visible block, nested children included. Blocks use `toMarkdown({ data, locale })` when they define it. Otherwise `fallbackMarkdown` (`src/lib/markdown.ts`) prints the label field as `##`, then the text, textarea and rich text fields, skipping URL fields, hidden fields and Payload's array `id`. `lexicalToMarkdown` handles headings, paragraphs, lists, quotes, links (through `safeUrl`), bold, italic and code. Both bundled blocks (hero, rich text) have their own `toMarkdown`. Noindex and opted-out pages are a 404 and get no link. Published pages get `<link rel="alternate" type="text/markdown">` through `alternates.types`. `urlField` now marks its fields with `custom.atelierUrl`.

Tests: `src/lib/markdown.test.ts` (2), and `dev/e2e/seo.e2e.spec.ts`: exact Markdown for a page with a hero, an FAQ block (fallback) and a hidden block; the Arabic copy; the head link; 404 for opted-out and draft pages.

Note: the README install steps (M9) must list the two optional AIO route files.
