---
id: "block-fixture-checks-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m5", "a11y", "performance"]
order: 35
---

# Fixture page: accessibility and Lighthouse

Covers: NFR-02, NFR-06.

A fixture page with every bundled block in both locales. axe with zero serious or critical issues; Lighthouse mobile green in a production build.

## Acceptance

- [ ] NFR-02 Performance (public): a published page built from bundled blocks scores green Core Web Vitals in Lighthouse mobile (LCP at most 2.5 s, CLS at most 0.1, TBT under 200 ms) on a production build. The plugin adds 0 KB of client JS to public pages (FR-RENDER-02).
- [ ] NFR-06 Accessibility and locale: WCAG 2.2 AA for the editor and the markup of all 14 bundled blocks: keyboard path for every drag, focus moves on sidebar swap, labelled icon buttons, visible focus, colour contrast. Editor UI in English and Arabic, mirrored in Arabic.

> [!note]
> Milestone M5: block library. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
