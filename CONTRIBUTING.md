# Contributing

Thanks for your interest in the Bird TypeScript packages (`@messagebird/sdk` and `@messagebird/realtime`).

This repository is a **read-only release mirror**. The packages are maintained upstream, and each release is published here as a snapshot. Commits are not authored directly on this mirror.

## Issues

Issues are welcome here: bug reports, missing functionality, and questions all help. Include the package name and version (the release tag), your runtime (Node.js, browser, or edge) and its version, and a minimal reproduction where possible.

## Pull requests

Pull requests are welcome and reviewed here. Because this mirror is generated, an accepted change is **ported upstream** and ships in the next release rather than being merged on the mirror directly. When that happens, your commit is carried over with a `Co-authored-by` trailer so you keep authorship credit.

A few things to know before you open a PR:

- **Changes to generated files (`packages/sdk/src/generated/` and `packages/sdk/src/resources/*.gen.ts`) cannot be accepted.** That code is regenerated from Bird's public OpenAPI specification and surface catalog on every release, so edits there are overwritten. If something is wrong in generated output, open an issue describing the API behavior instead; the fix belongs in the spec or generator config.
- Hand-written SDK facade files (`packages/sdk/src/core/`, `packages/sdk/src/client.ts`, non-`*.gen.ts` files under `packages/sdk/src/resources/`) and the Realtime browser client (`packages/realtime/src/`) are the places for idiomatic improvements, bug fixes, and documentation.

## License

By contributing you agree that your contributions are licensed under the [MIT License](./LICENSE).
