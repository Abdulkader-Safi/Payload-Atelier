---
id: "seo-metadata-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m7", "seo"]
order: 40
---

# SEO fields and generateMetadata

Covers: FR-SEO-01, FR-SEO-02, FR-SEO-03, FR-SEO-04, FR-SEO-05.

Per-locale SEO group and settings tabs. Title, description, canonical, Open Graph, Twitter, hreflang plus x-default. Fallbacks to page title and site share image.

## Acceptance

- [ ] FR-SEO-01 [Must]: Each page has a settings screen with a title and, per locale: slug, meta title, meta description, social share image, canonical URL, a noindex toggle and an exclude-from-sitemap toggle. Plus the layout and structured data fields. Check: each field saves per locale and shows on that locale's public page.
- [ ] FR-SEO-02 [Must]: Every public page renders title, meta description, canonical, Open Graph and Twitter tags, and `hreflang` links to every published locale plus `x-default`. Check: the head of a bilingual page contains all of these, with absolute URLs.
- [ ] FR-SEO-03 [Must]: Meta title falls back to the page title, and the share image to a site default from site details. Check: no meta title, so `<title>` uses the page title.
- [ ] FR-SEO-04 [Must]: Noindex adds `robots: noindex` and removes the page from the sitemap, per locale. Check: noindex on Arabic only leaves English in the sitemap.
- [ ] FR-SEO-05 [Must]: Slugs are unique per locale, and slug fields explain themselves to a non-technical user (a help text and a URL preview). Check: saving a duplicate slug in the same locale shows a validation error naming the clashing page.

> [!note]
> Milestone M7: SEO and redirects. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
