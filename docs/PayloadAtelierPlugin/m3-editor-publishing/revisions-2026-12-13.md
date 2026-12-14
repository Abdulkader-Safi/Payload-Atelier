---
id: "revisions-2026-12-13"
status: "done"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T09:27:19.000Z"
labels: ["m3", "publishing"]
order: 22
---

# Revisions through Payload versions view

Covers: FR-PUB-04.

Link the toolbar to Payload's native versions view. Pruning per the M0 versions spike. Restore writes the draft only.

## Acceptance

- [x] FR-PUB-04 [Must]: Every publish keeps a revision. Lina browses revisions, compares two, and restores one into the draft, from a revisions screen linked from the editor. Revisions are pruned to a configurable count (default 20 published versions). Check: restoring last week's revision puts its content in the draft, and the live page changes only after Publish.

> [!note]
> Milestone M3: editor complete and publishing. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: a Revisions link in the toolbar to Payload's versions screen (browse, compare, restore). `pruneRevisions` (afterChange) keeps the newest `revisions.keep` published versions (default 20) and every version newer than the oldest of them; `maxPerDoc` is now unlimited because it counted autosaved drafts too. It uses `findVersions` and `db.deleteVersions`, the adapter method Payload's own cap uses.

Deviation: restore follows Payload's screen. "Restore as draft" writes only the draft; plain "Restore this version" also publishes, which the publish rule allows only for people with publish access. Payload reads the draft flag before any hook runs, so the plugin can't force draft-only restores without replacing its view.

Tests: `test/int/revisions.int.spec.ts` (also on MongoDB): pruning to 2 published versions keeps the drafts after them; a draft restore through REST changes the draft and leaves the live page. e2e: Revisions opens `/admin/collections/atelier-pages/:id/versions`.
