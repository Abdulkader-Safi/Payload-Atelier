---
id: "first-blocks-seed-2026-12-13"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T15:23:31.000Z"
labels: ["m1", "blocks", "setup"]
order: 10
---

# First bundled blocks and the dev seed

Hero and rich text as the first bundled blocks (Filament keys in camelCase). `dev/seed.ts` creating Home, About and a draft Contact in English and Arabic. Partial FR-LIB-01; the rest lands in M5.

> [!note]
> Milestone M1: foundation and public rendering. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Hero and rich text are the first bundled blocks, exported as `defaultBlocks` from the main entry and their components from `@binafold/payload-atelier/blocks` (for overrides). Both port Filament's templates. Keys are camelCase (`richText`, `ctaLabel`, `ctaUrl`). Classes are logical (`text-start`), so they hold in RTL, and colours come from tokens (`bg-atelier-primary`). Rich text renders the body with `@payloadcms/richtext-lexical/react` and the host's Lexical config. The hero image is an upload field that follows the `mediaCollection` option. That remap covers top-level fields only, and M5's array images need a deeper walk.

`safeUrl` (`src/lib/safe-url.ts`) ports Filament's `Url.php`: http, https, mailto, tel and sms, plus scheme-less paths and anchors. It also strips tabs and newlines inside the URL, since browsers drop them and `java\nscript:` would slip through. `urlField` refuses an unsafe link on save, and the hero calls `safeUrl` again at render. 25 hostile and friendly inputs are covered in `src/lib/safe-url.test.ts`.

`dev/seed.ts` fills an empty collection with Home and About (published) and Contact (draft), in English and Arabic, sharing one section order. Checked on a fresh in-memory MongoDB: Home and About resolve in both locales, and Contact stays hidden.

On the dev server, a hero page renders its heading and safe link, and a `javascript:` link is refused with a 400. SQLite and MongoDB pass 75 of 75. Postgres wasn't rerun because Docker was stopped; the CI matrix card covers it.

FR-LIB-01 stays open until M5 brings the other 12 blocks.
