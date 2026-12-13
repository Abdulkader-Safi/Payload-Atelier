---
id: "page-type-definitions-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m6", "page-types"]
order: 36
---

# definePageType with its own fields and sidebar entry

Covers: FR-TYPE-01, FR-TYPE-02, FR-TYPE-03.

`pageType` select, conditional field groups, nav links to filtered lists (fallback: one custom list view per type).

## Acceptance

- [ ] FR-TYPE-01 [Must]: Karim defines a page type (for example services) as one definition: key, labels, custom fields, a URL prefix, starter sections, the blocks its picker offers, a card component, and a schema.org type. Check: registering a `service` page type adds a Services entry to the admin sidebar with its own list.
- [ ] FR-TYPE-02 [Must]: All page types share one pages collection and the same editor. The plain Pages list shows only untyped pages. Check: a service doesn't appear under Pages; it appears under Services and opens in the same editor.
- [ ] FR-TYPE-03 [Must]: A page type's custom fields are any Payload fields, translated or shared, and the block components and card component can read them. Check: a service's `price` field shows on its settings screen and its card.

> [!note]
> Milestone M6: page types and the collection block. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
