---
id: "host-route-graph-2026-12-13"
status: "done"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T08:07:38.000Z"
labels: ["m8", "schema", "api"]
order: 47
---

# Graph for host routes

Covers: FR-SCHEMA-06.

`AtelierJsonLd` and `buildGraph` for the host's own routes, sharing the Organization `@id`.

## Acceptance

- [x] FR-SCHEMA-06 [Must]: Karim's own routes (a blog post page) can emit the same graph with their own nodes added, through an exported helper or component. Check: a blog route using the helper emits Organization and WebSite plus its Article node, with the publisher pointing at the shared Organization `@id`.

> [!note]
> Milestone M8: structured data. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: `AtelierJsonLd` (from `@binafold/payload-atelier/next`), a server component for host routes. It renders the site Organization and WebSite plus the route's own nodes. `nodes` can be a function that receives the origin and the shared `organization` and `website` `@id` references, so an Article can name the organization as publisher. `buildGraph` underneath is the same builder pages use. The dev app has `/blog/hello` as the example.

Test: `dev/e2e/seo.e2e.spec.ts`: `/blog/hello` emits the organization, website and its Article, with author and publisher pointing at the shared organization `@id`.
