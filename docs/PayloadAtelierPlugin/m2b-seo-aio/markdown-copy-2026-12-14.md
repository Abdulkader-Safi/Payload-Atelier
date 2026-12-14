---
id: "markdown-copy-2026-12-14"
status: "todo"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-14T06:34:31.000Z"
modified: "2026-12-14T06:34:31.000Z"
labels: ["seo-aio"]
order: 26
---

# Markdown copy of each page

Covers: FR-AIO (new).

Each published page is also served as Markdown at its path plus `.md` (`/about.md`, `/ar/about.md`), built from the same block data: each block can export a `toMarkdown`, with a fallback that uses its label field and text fields. Linked from the page with `<link rel="alternate" type="text/markdown">`.

## Acceptance

- [ ] /about.md returns the published page as Markdown with its headings and text, and drafts or opted-out pages give a 404.
- [ ] Every bundled block has a Markdown form.
