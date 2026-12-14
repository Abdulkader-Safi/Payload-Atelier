---
id: "site-details-2026-12-13"
status: "done"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T07:40:46.000Z"
labels: ["m4", "schema"]
order: 26
---

# Site details global

Covers: FR-SCHEMA-01.

`atelier-site` global with tabs Identity, Contact, Address and hours, Legal. Fields from Filament's `SiteDetails.php`, in camelCase.

## Acceptance

- [x] FR-SCHEMA-01 [Must]: A Site details screen holds the organisation: name, logo, social profiles, address, opening hours, contact points, and an optional LocalBusiness subtype. Check: each field saves (the graph card wires it into JSON-LD).

> [!note]
> Milestone M4: site details and menus. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: `atelier-site` global (`src/globals/site.ts`) with tabs Identity, Contact, Address and hours, Legal, ported from Filament's SiteDetails.php in camelCase. Name, description and street, locality and region are localized. The Address and hours tab shows only for a local business type, as in Filament. Profile URLs go through `urlField` (safeUrl), times must be HH:mm. Read is public, update uses `access.site`, defaulting to admin users. Help texts ported from Filament's English strings.

Tests: `test/int/site.int.spec.ts` (3): per-locale save, unsafe URL and bad time refused, public read and admin-only update.
