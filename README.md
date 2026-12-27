# npm-slack-log2md

[![Support Node of LTS](https://img.shields.io/badge/node-LTS-brightgreen.svg)](https://nodejs.org/)
[![npm version](https://badge.fury.io/js/slack-log2md.svg)](https://badge.fury.io/js/slack-log2md)
![test](https://github.com/akabekobeko/npm-slack-log2md/workflows/test/badge.svg)
[![Checked with Biome](https://img.shields.io/badge/Checked_with-Biome-60a5fa?style=flat&logo=biome)](https://biomejs.dev)

Slack log file (JSON) to Markdown file.

This repository is a monorepo using pnpm workspace.

|Directory|Description|
|---|---|
|[packages/slack-log2md](packages/slack-log2md)|The `slack-log2md` npm package. See its [README](packages/slack-log2md/README.md) for the installation and the usage.|
|[packages/examples](packages/examples)|Examples that refer to the local `slack-log2md`.|

## Development

[mise](https://mise.jdx.dev/) manages the versions of Node.js and pnpm. See [mise.toml](mise.toml).

```shell
$ mise install
$ pnpm install
```

Run the following scripts in the root directory.

|Script|Description|
|---|---|
|`pnpm test`|Run unit tests.|
|`pnpm run test:watch`|Run unit tests in watch mode.|
|`pnpm run lint`|Check lint and format with [Biome](https://biomejs.dev/).|
|`pnpm run format`|Fix lint and format with Biome.|
|`pnpm run tsc`|Build `slack-log2md`, then type check all packages without emitting files.|
|`pnpm run build`|Build `slack-log2md` to `packages/slack-log2md/dist`.|
|`pnpm run watch`|Build `slack-log2md` in watch mode.|
|`pnpm run examples`|Run the examples of JavaScript and TypeScript with the sample data.|
|`pnpm run examples:work`|Run the example with any data in `packages/examples/work/data`. See [packages/examples](packages/examples).|

## Release

Release notes are drafted by [Release Drafter](https://github.com/release-drafter/release-drafter) from the merged pull requests.

1. Create a pull request to `main`. It is labeled automatically by the branch name or the title, and the label decides the category of the release notes and the next version.
1. Merge the pull request. The draft of the next release is created or updated in [Releases](https://github.com/akabekobeko/npm-slack-log2md/releases).
1. Review the draft, edit the notes if necessary (e.g. migration guide of breaking changes), and publish it. The tag `vX.Y.Z` is created.
1. The `bump-version` workflow creates a pull request that updates `version` of `packages/slack-log2md/package.json`. Merge it.
1. Publish the package with `pnpm publish` in `packages/slack-log2md`. `prepack` cleans and builds `dist` before packing, so `pnpm pack` also generates it. `LICENSE` in the root directory is added to the package by pnpm.

|Label|Branch / Title|Category|Version|
|---|---|---|---|
|`breaking`|`feat!: xxxx`|💥 Breaking Changes|major|
|`feat`|`feat/xxxx`, `feat: xxxx`|🚀 Features|minor|
|`fix`, `bug`|`fix/xxxx`, `fix: xxxx`|🐛 Bug Fixes|patch|
|`docs`|`docs/xxxx`, `docs: xxxx`|📝 Documentation|patch|
|`chore`, `refactor`, `style`, `test`|`chore/xxxx`, `chore: xxxx`, ...|🧰 Maintenance|patch|
|`dependencies`|Added by Dependabot|⬆️ Dependencies|patch|
|`skip-changelog`|Added to the pull request of `bump-version`|Excluded from the release notes|-|

- The `breaking` label is added by `!` after the type of the title, or add it manually.
- The pull request of `bump-version` is created with `GITHUB_TOKEN`, so the `test` workflow is not triggered by it.

## ChangeLog

- [Releases](https://github.com/akabekobeko/npm-slack-log2md/releases)

## License

- [MIT](LICENSE)
