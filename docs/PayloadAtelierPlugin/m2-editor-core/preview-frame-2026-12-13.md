---
id: "preview-frame-2026-12-13"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T05:53:53.000Z"
labels: ["m2", "editor", "preview"]
order: 17
---

# Live preview iframe and click-to-select

Covers: FR-EDIT-03, FR-EDIT-04, FR-EDIT-05, FR-EDIT-08.

Iframe of the host's page with an editor preview token. Preview script (loaded only with a valid token): `atelier:refresh` triggers `router.refresh()`, clicks on `data-atelier-block` post `atelier:select`, `atelier:ready` reports whether Atelier's Tailwind styles loaded. Origin checked both ways. Timed e2e for the 1 s target.

## Acceptance

- [x] FR-EDIT-03 [Must]: The preview renders the real page: the site's own layout, block components and stylesheet, from the draft data. Check: a style change in the site's CSS shows in the preview after a reload, with no plugin change.
- [x] FR-EDIT-04 [Must]: The preview updates while Lina types, within 1 second of them pausing, without saving manually and without reloading the editor. Check: typing in a hero heading updates the preview within 1 s of the last keystroke (see NFR-01).
- [x] FR-EDIT-05 [Must]: A preview update keeps the scroll position and doesn't flash unstyled content. Check: scrolled to the footer, editing the footer keeps the footer in view.
- [x] FR-EDIT-08 [Must]: Clicking a section in the preview selects it in the sidebar. Check: click the FAQ, get its settings.

> [!note]
> Milestone M2: editor core. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: preview tokens in `src/lib/previewToken.ts` (HMAC-SHA256 with Payload's secret, one page, `timingSafeEqual`, expiry from `preview.linkExpiry`). The public route reads `?atelier-preview=`. With a valid token it renders that page's latest draft (found by id), in editing mode with hidden sections dimmed, and includes `PreviewBridge`. A bad or expired token is a 404, and pages without a token ship no plugin script. The bridge refreshes on `atelier:refresh` (`router.refresh()`, so scroll and CSS stay), posts `atelier:select` on a click in a section, `atelier:ready { stylesOk }` after probing `bg-atelier-primary`, and `atelier:painted` after each render. The editor checks both origin and source window. It shows the iframe with a refresh bar and a banner when styles are missing, and refreshes it after each save. The toolbar has Preview (draft in a new tab) and View live (once published).

Measured: about 800 ms from field fill to the new heading in the iframe (target 1 s), in PROGRESS.

Tests: `src/lib/previewToken.test.ts` (3), and `dev/e2e/preview.e2e.spec.ts` (5): draft in the real layout with styles and the timed 1 s update; click selects; scroll kept; hidden dimmed; Preview link renders the draft and a forged token is a 404.
