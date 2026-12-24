# Notes for agents

- Every piece of user-facing text (interface strings, errors, docs, README, changelog) follows [CONTENT.md](CONTENT.md). It is Polemic's content style; where it says Polemic, read Figure.
- The interface follows the Polemic UI kit, as the other apps do: the editor package's tokens (mauve grays), 28px rows, sentence case. Figure's one tint is raspberry `#b64466` (`src/index.css`), which is close to the red of an error: say an error in words too.
- The editor, the file format (`.figure.svg`, [docs/format.md](packages/diagrams/docs/format.md)) and the pictures are the workspace package `packages/diagrams` (`@scholarkit/diagrams`), shared with Cursive and Polemic: check them after a change. Change the format there first, and keep older files opening.
- Diagrams are kept in the browser (IndexedDB, `src/lib/storage.ts`), next to where the person saves them.
- Every change, feature or bug fix adds its line to the `## X.Y.Z (unreleased)` section at the top of [CHANGELOG.md](CHANGELOG.md), in the same pull request. Start that section with the next version if there is none: a minor bump for new features, a patch bump for fixes only. Changes the reader doesn't see (CI, refactors, tests) get no line.
- Releases are cut from that section by the Figure release workflow in Scholarkit; see [docs/releasing.md](docs/releasing.md). A release tags the version and publishes its notes; the browser app itself goes live with Promote.
- Figure is developed in the Scholarkit monorepo, in `apps/figure`, and mirrored to the public `dwarsbit/figure-oss` repository (GPL-3.0) on every change. Change it in Scholarkit: the next mirror overwrites changes made in the public repository. Keep it buildable on its own there: it may use the workspace's shared packages, nothing from other apps.
- The workflows in `.github/` run in the public repository, not in Scholarkit: CI and the release.
- Before you push: `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` for `@scholarkit/figure`, and the first three for `@scholarkit/diagrams`.
