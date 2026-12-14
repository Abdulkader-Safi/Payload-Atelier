---
id: "seo-metadata-2026-12-13"
status: "done"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T07:54:12.000Z"
labels: ["m7", "seo"]
order: 40
---

# SEO fields and generateMetadata

Covers: FR-SEO-01, FR-SEO-02, FR-SEO-03, FR-SEO-04, FR-SEO-05.

Per-locale SEO group and settings tabs. Title, description, canonical, Open Graph, Twitter, hreflang plus x-default. Fallbacks to page title and site share image.

## Acceptance

- [x] FR-SEO-01 [Must]: Each page has a settings screen with a title and, per locale: slug, meta title, meta description, social share image, canonical URL, a noindex toggle and an exclude-from-sitemap toggle. Plus the layout and structured data fields. Check: each field saves per locale and shows on that locale's public page.
- [x] FR-SEO-02 [Must]: Every public page renders title, meta description, canonical, Open Graph and Twitter tags, and `hreflang` links to every published locale plus `x-default`. Check: the head of a bilingual page contains all of these, with absolute URLs.
- [x] FR-SEO-03 [Must]: Meta title falls back to the page title, and the share image to a site default from site details. Check: no meta title, so `<title>` uses the page title.
- [x] FR-SEO-04 [Must]: Noindex adds `robots: noindex` and removes the page from the sitemap, per locale. Check: noindex on Arabic only leaves English in the sitemap.
- [x] FR-SEO-05 [Must]: Slugs are unique per locale, and slug fields explain themselves to a non-technical user (a help text and a URL preview). Check: saving a duplicate slug in the same locale shows a validation error naming the clashing page.

> [!note]
> Milestone M7: SEO and redirects. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: a localized `seo` group on pages (meta title, meta description, share image, canonical through `urlField`, noindex, exclude from sitemap), with Filament's help texts. `pageMetadata` (`src/next/metadata.ts`) is a port of Filament's meta partial. It emits the title (meta title, else page title), the description, robots (noindex only, since index is the default), the canonical (the field, else the page's own URL), hreflang for every locale the page has a path in plus `x-default`, Open Graph and Twitter tags. All URLs are absolute. The share image falls back to the Site details default. The sitemap drops noindex and excluded pages per locale. Slugs get a plain help text, and a duplicate in the same locale is refused with a message naming the page that has it.

Two fixes on the way:
- Upload fields (share image, logo) are only added when the media collection exists, so a site without one still starts. The FR-INSTALL-05 test caught it.
- Absolute URLs fall back to the request's own origin when `serverURL` isn't set.

FR-SEO-01 stays open until the settings-tabs card puts these fields in the SEO & AIO tab.

Deviation: FR-SEO-05's "URL preview" is a help text showing the address pattern (`example.com/your-slug`) beside Payload's own slug field, not a live preview.

Tests: `dev/e2e/seo.e2e.spec.ts` (3): the head of a bilingual page, title fallback, noindex on Arabic only (robots tag plus sitemap), canonical override. One case in `test/int/pages.int.spec.ts`: a duplicate slug names the owner, and the same slug in another locale is fine.

## Done

FR-SEO-01 closed by the settings-tabs card.
