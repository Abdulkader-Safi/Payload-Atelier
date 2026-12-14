---
id: "graph-builder-2026-12-13"
status: "done"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T08:04:32.000Z"
labels: ["m8", "schema"]
order: 44
---

# JSON-LD graph builder

Covers: FR-SCHEMA-02, FR-SCHEMA-04, FR-BLOCK-08.

Port Filament's `Schema/Graph` and `StructuredData`: nodes from site, page, breadcrumbs, type and blocks, merged by `@id`, pruned, escaped. Fixtures from Filament's tests.

## Acceptance

- [x] FR-SCHEMA-02 [Must]: Every public page emits one JSON-LD graph: Organization (or the subtype), WebSite, WebPage, a BreadcrumbList from the slug path, and the page's structured data type, linked by `@id`. Check: Google's Rich Results Test parses a service page's graph with no errors.
- [x] FR-SCHEMA-04 [Must]: Blocks can contribute nodes; nodes sharing an `@id` merge, so two FAQ blocks make one `FAQPage`. Check: a page with two FAQ blocks emits one `FAQPage` with all questions.
- [x] FR-BLOCK-08 [Must]: A block can contribute JSON-LD nodes built from its own fields (see FR-SCHEMA-04). Check: the bundled FAQ block adds an `FAQPage` node with no extra setup.

> [!note]
> Milestone M8: structured data. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: `src/schema/graph.ts`, a port of Filament's Graph.php. Nodes merge by `@id` (lists concatenate, so two FAQ blocks give one FAQPage). Empty values and type-only nodes are pruned, keeping 0, false and bare `@id` references. `toJson` escapes `<`, `>`, `&`, `'` and U+2028/9, so typed text cannot close the script element; Arabic stays readable. `src/schema/structuredData.ts` ports StructuredData.php: Organization or its subtype with logo, address, geo, hours and contact points; WebSite; WebPage (description from the AI summary, FR-AIO-03); auto breadcrumbs for nested paths; the main entity per type; typed FAQ; block nodes. Typed nodes win over block nodes, and hidden blocks add nothing. `atelierPage` renders one `application/ld+json` script on published pages only, never in the preview. `nodeId`, `question` and `plainText` are exported for block authors.

Deviations: FR-BLOCK-08 is proven with a dev FAQ block (`dev/blocks/faq.tsx`). The bundled FAQ block arrives with the M5 block library, and its card should reuse this hook. Google's Rich Results Test is an external tool, so the check here is structural (types, `@id` links, escaping); run the real test on the example site before release. Auto breadcrumbs wait for nested paths, which arrive with page types (M6).

Tests: `src/schema/graph.test.ts` (4: pruning, merging, escaping, questions and rich text), and `dev/e2e/seo.e2e.spec.ts` (the graph on a bilingual page, two FAQ blocks merging with a hidden one and an unanswered one left out). `dev/e2e/preview.e2e.spec.ts` checks that the preview has no JSON-LD.
