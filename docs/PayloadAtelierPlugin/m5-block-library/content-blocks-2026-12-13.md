---
id: "content-blocks-2026-12-13"
status: "done"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T10:35:47.000Z"
labels: ["m5", "blocks"]
order: 30
---

# Remaining content blocks

Covers: FR-LIB-01, FR-LIB-07.

Features, logo wall, testimonials, CTA, FAQ, image, gallery. Filament keys in camelCase, Tailwind 4 with website template conventions, RTL-correct, required alt text.

## Acceptance

- [x] FR-LIB-01 [Must]: The plugin ships 14 ready blocks, exported as `defaultBlocks`: hero, features, logo wall, testimonials, CTA, FAQ, rich text, image, gallery, collection, header, footer, contact form, raw HTML. Keys and field names match Filament Atelier where Payload allows. Check: each block can be added, edited in both locales and published. Each renders responsive markup. Each is correct in RTL.
- [x] FR-LIB-07 [Must]: Bundled image fields require alt text, per locale when the image block is translated. Check: saving an image block with an empty alt in the default locale shows a validation error.

> [!note]
> Milestone M5: block library. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: `features`, `logoWall`, `testimonials`, `cta`, `faq`, `image` and `gallery` in `src/blocks/`, ported from the Blade views with Filament's keys in camelCase (`cta_label` is `ctaLabel`), the same defaults, the same translatable fields, and token classes (`text-atelier-muted`, `border-atelier-border`, `bg-atelier-primary`) where Filament used neutral greys. Logical utilities and `<q>` (quote marks per language) keep them right in RTL. Every link goes through `safeUrl`. The FAQ block adds its questions as one `FAQPage` per page, as Filament does, and replaces the dev app's stand-in FAQ block. `src/blocks/media.ts` holds the shared media helpers; the registry now points uploads nested in arrays at the media collection too.

FR-LIB-07: `altField` requires alt text once an image is chosen, in the default locale only (other locales fall back to it). Drafts skip validation, so it applies on publish. Logo names are required and used as alt text; testimonial photos are decorative (`alt=""`).

Deviations: the features icon is a short mark (an emoji or symbol), not a Heroicon name, since no icon set ships to the site. Gallery images are translated with their alt text (Filament translated only the heading), so alt text can be written per language. The CTA offers padding only: its panel is the primary colour already.

Tests: `test/int/blocks.int.spec.ts` (every bundled block renders from its defaults; text, links, images and alt; an unsafe logo link dropped; publish refused without alt, draft allowed, Arabic falls back). The FAQ and Markdown e2e tests now run on the bundled block. Header, footer, contact form and raw HTML have their own cards.
