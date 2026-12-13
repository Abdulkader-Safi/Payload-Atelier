---
id: "example-website-2026-12-13"
status: "done"
priority: "high"
assignee: "safi"
dueDate: null
created: "2026-12-13T12:09:20.000Z"
modified: "2026-12-13T12:09:20.000Z"
labels: ["m1", "tooling", "testing"]
order: 6
---

# Example host app for building and testing the plugin

Covers: FR-INSTALL-01 (supports its check), NFR-08.

Add `examples/website/`: Payload's website template with `@binafold/payload-atelier` installed from the `pnpm pack` tarball, so every milestone is tested in a real host the way users install it.

- [x] Website template generated with `create-payload-app@3.96.0 -t website`, SQLite, port 3001
- [x] `pnpm atelier` packs the built plugin and installs it
- [x] `atelier()` added to the template's plugins
- [x] Production `pnpm build` passes
- [x] Template's Playwright tests pass with the plugin installed
- [x] Spec change recorded in 04 and 05, regenerated into 06

## Done

Built as described. The install resolves the plugin to `dist/`, the build passes, and the template's 4 Playwright tests pass. Also checked here: a plain template doesn't leave stuck `generate:types` processes, so that problem belongs to `dev/` only.

> [!note]
> `pnpm-lock.yaml` isn't committed in the example because the tarball hash changes on every build.
