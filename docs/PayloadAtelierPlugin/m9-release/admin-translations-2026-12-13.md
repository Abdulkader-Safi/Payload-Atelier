---
id: "admin-translations-2026-12-13"
status: "backlog"
priority: "medium"
assignee: "safi"
dueDate: null
created: "2026-12-13T10:00:00.000Z"
modified: "2026-12-13T10:00:00.000Z"
labels: ["m9", "i18n"]
order: 48
---

# English and Arabic admin strings

Covers: FR-ADMIN-01, FR-ADMIN-02.

Port Filament's `lang/en` and `lang/ar` into `config.i18n.translations` under `atelier`, English fallback wrapper, RTL check of the editor.

## Acceptance

- [ ] FR-ADMIN-01 [Must]: The editor and every screen the plugin adds are translated into English and Arabic, following Payload's admin language. In Arabic the editor runs right to left. Check: switching the admin language to Arabic shows the editor in Arabic and mirrored.
- [ ] FR-ADMIN-02 [Must]: A string missing from a translation falls back to English. Translations live in one file per language that contributors can add to. Check: delete a key from the Arabic file. The English string shows.

> [!note]
> Milestone M9: admin language, quality bars and release. Full context in `docs/spec/06-build-spec.md`, section 8. Starts after the previous milestone's exit criteria pass.
