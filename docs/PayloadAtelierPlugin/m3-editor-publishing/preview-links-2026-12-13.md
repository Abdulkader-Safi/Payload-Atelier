---
id: "preview-links-2026-12-13"
status: "done"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-14T09:27:19.000Z"
labels: ["m3", "publishing", "security"]
order: 23
---

# Signed share preview links

Covers: FR-PUB-05, FR-EDIT-20, NFR-03.

`POST /api/atelier/preview-link`. HMAC-SHA256 token over page id and expiry with `PAYLOAD_SECRET`, `timingSafeEqual`, one page only, default 24 h. Preview responses send `X-Robots-Tag: noindex` and `Cache-Control: private, no-store`.

## Acceptance

- [x] FR-PUB-05 [Must]: A signed, expiring preview link shows the current draft to anyone holding it, without a login. Expiry defaults to 24 hours and is configurable. Check: the link works in a private window; it returns 404 after expiry or when tampered with.
- [x] FR-EDIT-20 [Should]: The editor offers a shareable preview link from the toolbar (see FR-PUB-05). Check: it opens in a private window.
- [x] NFR-03 Security: no stored HTML from rich text is rendered unescaped except through Payload's own rich text converters; the raw HTML block is opt-in (FR-LIB-05); every URL a client can type goes through one safe-URL check before it reaches an `href`; preview tokens are signed and expire; every plugin endpoint checks Payload access.

> [!note]
> Milestone M3: editor complete and publishing. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.

## Done

Built: `POST /api/atelier/preview-link` `{ pageId }` (logged-in users who can read the draft) returns a fresh signed link and its lifetime. The editor's Share menu makes one, shows it with "Copy link" and how long it lasts. Tokens are HMAC-SHA256 over page, maker and expiry with `timingSafeEqual` (built in M2); the preview reads the draft with the maker's access.

Deviation: preview responses carry `Cache-Control: private, no-store` (Next sends it for these dynamic pages) and a robots noindex meta tag, and robots.txt disallows `atelier-preview=` URLs, but no `X-Robots-Tag` header: a Next page component can't set response headers, and the plugin ships no middleware.

Tests: e2e: the link opens in a new browser context with no login (200, the draft heading, no-store, noindex); a link with one changed signature character is a 404; the unpublished page itself is a 404. Expiry is covered by `src/lib/previewToken.test.ts`.
