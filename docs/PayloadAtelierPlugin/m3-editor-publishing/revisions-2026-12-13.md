---
id: "revisions-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m3", "publishing"]
order: 22
---

# Revisions through Payload versions view

Covers: FR-PUB-04.

Link the toolbar to Payload's native versions view. Pruning per the M0 versions spike. Restore writes the draft only.

## Acceptance

- [ ] FR-PUB-04 [Must]: Every publish keeps a revision. Lina browses revisions, compares two, and restores one into the draft, from a revisions screen linked from the editor. Revisions are pruned to a configurable count (default 20 published versions). Check: restoring last week's revision puts its content in the draft, and the live page changes only after Publish.

> [!note]
> Milestone M3: editor complete and publishing. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
