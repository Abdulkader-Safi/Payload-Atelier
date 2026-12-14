---
id: "structured-data-types-2026-12-13"
status: "done"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T08:07:38.000Z"
labels: ["m8", "schema"]
order: 45
---

# Structured data types and fields

Covers: FR-SCHEMA-03.

Ten types, fields per type from Filament's `PageTypes.php`, names and dates reused from the page.

## Acceptance

- [x] FR-SCHEMA-03 [Must]: Page settings offer a structured data type from ten: standard, about, contact, listing, article, service, product, event, person, job vacancy. Picking one reveals only the fields it needs, and reuses page data (title, dates) instead of asking twice. Check: picking "service" reveals service fields and emits a `Service` node linked through `mainEntity`.

> [!note]
> Milestone M8: structured data. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: `src/collections/schemaFields.ts` adds the `schema` group to the SEO & AIO tab. It offers ten types (standard, about, contact, listing, article, service, product, event, person, job vacancy), stored as those keys and mapped to schema.org types. The `data` fields follow 05 and show only for the type that uses them. Names come from the page title and dates from publishing; the fields say what an empty value falls back to. The builder adds the main entity with its type fields (Offer, Place, MonetaryAmount and so on, ported from Filament) and links it from the WebPage through `mainEntity`. About, contact and listing replace the WebPage type.

Test: `dev/e2e/seo.e2e.spec.ts`: picking Service in the admin shows serviceType but not sku or author, autosaves, and the published page has a Service node named from the title, linked by `mainEntity`, with the provider pointing at the organization.
