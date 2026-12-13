---
id: "tokens-tailwind-2026-12-13"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T14:15:51.000Z"
labels: ["m1", "styling"]
order: 8
---

# Design tokens and the Tailwind entry file

Covers: FR-TOKEN-01, FR-TOKEN-02, FR-TOKEN-03, FR-TOKEN-04.

`AtelierTokens` emitting `--atelier-*` variables with defaults pointing at shadcn variables plus literal fallbacks (Filament's `Tokens.php` values). Token references in block fields resolve to `var(...)`. RTL font via `[dir='rtl']`. Ship `tailwind.css` with `@source` for the compiled blocks and `@theme inline`.

## Acceptance

- [x] FR-TOKEN-01 [Must]: The plugin ships default design tokens (colours, fonts, spacing, content widths), and Karim overrides any single token in plugin options without restating the group. Check: set only `color.primary`. Primary changes everywhere. Nothing else moves.
- [ ] FR-TOKEN-02 [Must]: Tokens reach the public page and the editor preview as CSS custom properties from the same place, so the two can't drift. Check: changing a token value changes both the preview and the public page, with no other edit.
- [x] FR-TOKEN-03 [Must]: A block field can store a token reference (for example a background choice of `color.primary`) instead of a literal value, and it renders as the token's variable. Check: changing the token's value recolours every section that references it.
- [x] FR-TOKEN-04 [Must]: The RTL font stack applies to any locale whose direction is RTL, keyed on `dir`, not on a locale code. Check: adding a Hebrew locale marked RTL gets the RTL font stack with no token change.

> [!note]
> Milestone M1: foundation and public rendering. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

The token code landed with the render pipeline (`mergeTokens`, `tokenVar`, `AtelierTokens`). This card adds `src/styles/tailwind.css`, exported as `@binafold/payload-atelier/tailwind.css`. It holds `@source ".."` so Tailwind scans the plugin's own components, and an `@theme inline` block that maps each token to a Tailwind value, such as `bg-atelier-primary` or `max-w-atelier-prose`. `copyfiles` already puts it in `dist/styles/` at build time.

Checked by compiling it with the example site's Tailwind 4.3.5: all four sample classes come out pointing at the `--atelier-*` variables. `src/lib/tokens.test.ts` covers the single-token override, token references, the RTL font keyed on `dir`, and that every default token appears in `tailwind.css`.

FR-TOKEN-02 stays open until the M2 preview renders `AtelierTokens` too. The example site gets the CSS import in the end-of-milestone run, after `pnpm atelier` installs a tarball that has the file.
