---
id: "scheduled-publish-2026-12-13"
status: "done"
priority: "low"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T09:27:19.000Z"
labels: ["m3", "publishing"]
order: 25
---

# Scheduled publishing when jobs exist

Covers: FR-PUB-07.

Could. Only when the host config already runs Payload jobs; hidden otherwise. Skip if time is short.

## Acceptance

- [x] FR-PUB-07 [Could]: Lina schedules a publish for a future date and time. Check: a page scheduled for 10:00 goes live by 10:05.

> [!note]
> Milestone M3: editor complete and publishing. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: Payload's own `schedulePublish` is turned on when the host config runs jobs (`jobs.autoRun`, tasks or workflows); otherwise it stays hidden. The job publishes as the person who scheduled it with access checks on, so `access.publish` applies.

Deviation: scheduling is in Payload's document view (the Publish menu), not in the full-screen editor.

Tests: `test/int/revisions.int.spec.ts`: queued with a past `waitUntil`, an admin's scheduled publish is live after `payload.jobs.run()`; an editor's fails and the page stays a draft.
