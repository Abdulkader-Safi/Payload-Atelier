---
id: "tokens-tailwind-2026-12-13"
status: "backlog"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m1", "styling"]
order: 8
---

# Design tokens and the Tailwind entry file

Covers: FR-TOKEN-01, FR-TOKEN-02, FR-TOKEN-03, FR-TOKEN-04.

`AtelierTokens` emitting `--atelier-*` variables with defaults pointing at shadcn variables plus literal fallbacks (Filament's `Tokens.php` values). Token references in block fields resolve to `var(...)`. RTL font via `[dir='rtl']`. Ship `tailwind.css` with `@source` for the compiled blocks and `@theme inline`.

## Acceptance

- [ ] FR-TOKEN-01 [Must]: The plugin ships default design tokens (colours, fonts, spacing, content widths), and Karim overrides any single token in plugin options without restating the group. Check: set only `color.primary`. Primary changes everywhere. Nothing else moves.
- [ ] FR-TOKEN-02 [Must]: Tokens reach the public page and the editor preview as CSS custom properties from the same place, so the two can't drift. Check: changing a token value changes both the preview and the public page, with no other edit.
- [ ] FR-TOKEN-03 [Must]: A block field can store a token reference (for example a background choice of `color.primary`) instead of a literal value, and it renders as the token's variable. Check: changing the token's value recolours every section that references it.
- [ ] FR-TOKEN-04 [Must]: The RTL font stack applies to any locale whose direction is RTL, keyed on `dir`, not on a locale code. Check: adding a Hebrew locale marked RTL gets the RTL font stack with no token change.

> [!note]
> Milestone M1: foundation and public rendering. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
