---
id: "typed-faq-breadcrumbs-2026-12-13"
status: "done"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T08:07:38.000Z"
labels: ["m8", "schema"]
order: 46
---

# Typed FAQ and breadcrumbs

Covers: FR-SCHEMA-05.

Per-locale typed entries that win over block-derived ones.

## Acceptance

- [x] FR-SCHEMA-05 [Must]: FAQ entries and breadcrumbs can be typed per locale on page settings. Typed entries win over block-derived ones. Check: a question typed and also block-derived is listed once.

> [!note]
> Milestone M8: structured data. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: the `schema` group has a localized `faq` array (question, answer) and `breadcrumbs`: mode (from the page address, typed, or none) and a localized `items` array (label, url through `urlField`; empty url means this page). A typed FAQ takes the FAQPage `@id`, so block-derived FAQ nodes for that page are skipped and a question is listed once.

Deviation: breadcrumbs also offer "None", as in Filament, beside the auto and custom modes 05 lists.

Test: `dev/e2e/seo.e2e.spec.ts`: a question typed and also in an FAQ block appears once with the typed answer; English and Arabic each get their own typed breadcrumbs.
