---
id: "publish-endpoints-2026-12-13"
status: "backlog"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m1", "api", "publishing"]
order: 5
---

# Publish and unpublish endpoints

Covers: FR-PUB-02.

`POST /api/atelier/publish` and `/unpublish`, thin wrappers over Payload's update with `_status`. Set `firstPublishedAt` and `lastPublishedAt` in `afterChange`.

## Acceptance

- [ ] FR-PUB-02 [Must]: Publish makes the current draft live. Unpublish takes the page offline (public 404) without deleting it. Check: both work from the toolbar. Both work from page settings.

> [!note]
> Milestone M1: foundation and public rendering. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
