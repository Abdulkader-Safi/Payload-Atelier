---
id: "publish-access-2026-12-13"
status: "done"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T09:27:19.000Z"
labels: ["m3", "publishing", "security"]
order: 24
---

# Publish permission

Covers: FR-PUB-06.

`access.publish` defaulting to `update`. Enforced in a `beforeChange` hook so REST and GraphQL can't bypass it, and reflected in the UI as a disabled Publish button with a tooltip.

## Acceptance

- [x] FR-PUB-06 [Must]: Publish and unpublish respect `access.publish`, which defaults to the `update` rule. Check: with `access.publish` limited to admins, Lina's Publish button is disabled with a tooltip.

> [!note]
> Milestone M3: editor complete and publishing. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: the editor asks the server whether this user may publish this page (`canPublish`, the same rule and query matching as the `publishAccess` hook) and marks Publish `aria-disabled` with the reason as its tooltip, so it stays focusable. The server check is unchanged. The dev app now has a `users` collection with a role and a seeded editor, `lina@example.com`, whom its `access.publish` keeps from publishing.

Tests: e2e as Lina: Publish is aria-disabled with the tooltip, clicking does nothing, and the publish endpoint answers 403; as the admin, Publish works. `canPublish` integration test for both roles.
