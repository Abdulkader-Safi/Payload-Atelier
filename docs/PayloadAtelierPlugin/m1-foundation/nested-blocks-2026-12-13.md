---
id: "nested-blocks-2026-12-13"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T14:59:48.000Z"
labels: ["m1", "api", "blocks"]
order: 9
---

# Nested blocks in the API and renderer

Covers: FR-BLOCK-10.

Should. `allowedChildren` on a block definition, child rows rendered through `RenderBlocks` and passed as `children`. No bundled block uses it; prove it with a test-only columns block.

## Acceptance

- [ ] FR-BLOCK-10 [Should]: A block can render child blocks (nesting), with the allowed child types declared on the parent. Check: a test "columns" block holds two child blocks, and both render and edit.

> [!note]
> Milestone M1: foundation and public rendering. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

A block with `allowedChildren` gets a `children` blocks field holding those block types. It isn't localized, like `sections`. `RenderBlocks` renders the child rows and passes them to the parent as `children`, with hidden children skipped the same way. Children nest one level only, so a block that allows itself can't recurse forever. An unknown key in `allowedChildren` throws at startup.

Proven with a dev-only `columns` block (`dev/blocks/columns.tsx`): both child notes render inside its grid on the dev server, child rows save through the Local API, and `test/int/render.int.spec.ts` checks the nesting. The "edit" half of the check comes with the M2 editor. The render tests now use React's `prerender`, because the synchronous renderer can't wait for the nested async `RenderBlocks`.

Found on the Postgres run: Payload stores a `select` as a Postgres enum, so removing a layout from the config made the schema push fail on existing rows. `layout` and the `background` control are now text fields (`src/lib/keyField.ts`) with a save hook that maps unknown keys to the default. Recorded in 04, 05, 06 and PROGRESS.md. The 100-autosave spike test also got a 60 s limit, since it takes about 26 s on Postgres.

All three adapters pass, 48 tests on each.
