---
id: "redirects-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m7", "seo", "database"]
order: 43
---

# Slug change redirects

Covers: FR-SITE-04, FR-SITE-05.

`atelier-redirects` written by an `afterChange` hook, pointing at page ids. Single-hop 301s, 404 when the target is unpublished.

## Acceptance

- [ ] FR-SITE-04 [Must]: Changing a published page's slug writes a 301 from the old URL to the page. A page renamed twice sends both old URLs to its current URL, with no chain. Check: after two renames, both old URLs 301 to the current one in a single hop.
- [ ] FR-SITE-05 [Must]: A redirect to an unpublished page returns 404 instead of redirecting. Check: unpublish the target; old URLs 404.

> [!note]
> Milestone M7: SEO and redirects. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
