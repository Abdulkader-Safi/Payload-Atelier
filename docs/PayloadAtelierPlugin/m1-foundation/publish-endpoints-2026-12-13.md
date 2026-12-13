---
id: "publish-endpoints-2026-12-13"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T13:43:27.000Z"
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

## Done

Built `POST /api/atelier/publish` and `/unpublish` (`src/endpoints/publish.ts`). Each is a Payload update with `_status`, and Payload builds it on the latest version, so publishing ships the current draft. They return 400 without `pageId`, 404 for a missing page or an id the adapter can't parse, 403 from the publish rule, and 409 with field errors when the draft fails validation. They're only added when the plugin is enabled.

The publish rule lives in a collection `beforeOperation` hook (`src/hooks/publish.ts`), the one hook that sees the `draft` flag. A write without `draft` that publishes, unpublishes or edits a live page needs `access.publish`, which defaults to the update rule. Query-style rules are checked against the page with a count. Local API calls that override access skip the check, as Payload's own checks do. `firstPublishedAt` is set once and `lastPublishedAt` on every publish.

Security fix from the automated review: the default rules now require a user from the admin's auth collection, not any logged-in user. A customer account can't edit pages.

Tests (`test/int/publish.int.spec.ts`, `publish-access.int.spec.ts`) go through Payload's real REST handler and pass on SQLite, Postgres and MongoDB. They cover publishing the latest draft, the publish dates, unpublishing, visitors and unknown pages getting 404, `access.publish: () => false` blocking all four routes to a live change while drafts still save, and a customer-collection user getting 403.

The "from the toolbar" half of FR-PUB-02 lands with the M2 editor. Page settings use Payload's own Publish and Unpublish buttons, which go through the same hook.
