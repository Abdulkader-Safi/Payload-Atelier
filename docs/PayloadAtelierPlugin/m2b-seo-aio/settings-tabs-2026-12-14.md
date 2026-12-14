---
id: "settings-tabs-2026-12-14"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-14T06:34:31.000Z"
modified: "2026-12-14T07:54:12.000Z"
labels: ["seo-aio"]
order: 22
---

# Page settings in two tabs

Covers: FR-SEO-01 (amended).

Payload's edit view for a page gets two tabs, like the website template: Content (title, slug, path, home page, layout, page type fields; sections stay in the visual editor) and SEO & AIO (meta fields, share image, canonical, noindex, sitemap toggle, structured data, AI summary, AI crawler opt-out).

## Acceptance

- [x] The page edit screen shows Content and SEO & AIO tabs, and the sections field isn't on it.
- [x] Every SEO & AIO field saves per locale where the spec says so.

## Done

Built: page settings in two unnamed tabs (data stays flat): Content (title) and SEO & AIO (the `seo` group). Slug, path, home page and layout stay in the sidebar, which shows beside both tabs. The sections field is `admin.hidden`, so rows are edited only in the visual editor, and settings autosaves keep them intact. Page type fields join the Content tab in M6, and the AI fields join SEO & AIO with their cards.

Deviation: slug, path, home page and layout sit in the sidebar instead of the Content tab, as in Payload's website template, so they show beside both tabs.

Test: `dev/e2e/seo.e2e.spec.ts`: both tabs show, sections are hidden, a meta title typed in SEO & AIO autosaves, and the sections survive.
