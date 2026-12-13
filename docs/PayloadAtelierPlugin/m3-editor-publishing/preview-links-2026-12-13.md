---
id: "preview-links-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m3", "publishing", "security"]
order: 23
---

# Signed share preview links

Covers: FR-PUB-05, FR-EDIT-20, NFR-03.

`POST /api/atelier/preview-link`. HMAC-SHA256 token over page id and expiry with `PAYLOAD_SECRET`, `timingSafeEqual`, one page only, default 24 h. Preview responses send `X-Robots-Tag: noindex` and `Cache-Control: private, no-store`.

## Acceptance

- [ ] FR-PUB-05 [Must]: A signed, expiring preview link shows the current draft to anyone holding it, without a login. Expiry defaults to 24 hours and is configurable. Check: the link works in a private window; it returns 404 after expiry or when tampered with.
- [ ] FR-EDIT-20 [Should]: The editor offers a shareable preview link from the toolbar (see FR-PUB-05). Check: it opens in a private window.
- [ ] NFR-03 Security: no stored HTML from rich text is rendered unescaped except through Payload's own rich text converters; the raw HTML block is opt-in (FR-LIB-05); every URL a client can type goes through one safe-URL check before it reaches an `href`; preview tokens are signed and expire; every plugin endpoint checks Payload access.

> [!note]
> Milestone M3: editor complete and publishing. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
