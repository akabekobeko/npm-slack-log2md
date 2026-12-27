# slack-log2md

[![Support Node of LTS](https://img.shields.io/badge/node-LTS-brightgreen.svg)](https://nodejs.org/)
[![npm version](https://badge.fury.io/js/slack-log2md.svg)](https://badge.fury.io/js/slack-log2md)
![test](https://github.com/akabekobeko/npm-slack-log2md/workflows/test/badge.svg)
[![Checked with Biome](https://img.shields.io/badge/Checked_with-Biome-60a5fa?style=flat&logo=biome)](https://biomejs.dev)

Slack log file (JSON) to Markdown file.

## Installation

```shell
$ npm install slack-log2md
```

## Usage

Markdown file is generated from Slack log file JSON by running CLI or Node.js API.

### Markdown

The generated Markdown file has the following format.

```markdown
# 2019-10-31

|Time|Icon|Name|Message|
|---|---|---|---|
|13:43|![](https://example.com/test/72.png)|test|`@test` has joined the channel|
|07:02|![](https://example.com/test/72.png)|test|`@test` `#general` Sample message<br>Sample<br><br>Sample|
|07:02|![](https://example.com/bot/72.png)|Sample Bot|🇬🇧: Sample message.|
|15:22|![](https://example.com/test/72.png)|test|Quote: <br><blockquote>Sample<br>Text</blockquote>Please read the above.|
|18:09|![](https://example.com/test/72.png)|test|Code: <br><pre>const value = 'code';<br>console.log(value);</pre><br>Please read the above.|
|18:09|![](https://example.com/test/72.png)|test|Files.<br>https://example.com/files/sample.jpg<br>https://example.com/files/sample.md|
|18:09|![](https://example.com/test/72.png)|test|Sample.<br>Pre-text<blockquote>[sample/example] Text</blockquote><br><blockquote><!here> Text</blockquote>|
```

- The message is output as a `<table>` tag.
- If a profile image is set for the user, the URL is referenced and displayed.
- The user will use the display name if there is one, otherwise it will be the account name.
- The time is always UTC.
- `@user` and `#channel` in the body text enclose the target name in `<code>` tags.
- Emoji code (e.g. `:smile:`, `:flag-gb:`, ...etc)  is converted to the corresponding Unicode character.
- Convert line breaks `\n` to `<br>` tags.
- Convert quotes (`> text`, `&gt; text` on log) to `<blockquote>` tags.
- Convert code block to `<pre>` tags.

### CLI

```shell
Usage: slack-log2md [options]

Slack log file (JSON) to Markdown file.

Options:
  -i, --input <Path>          Directory path of the JSON file exported from Slack.
  -o, --output <Path>         Directory path to output Markdown file converted from JSON.
  -r, --report                Display the process reports, default is disable.
  --grouping-same-day-by-utc  Output Markdown grouped on the same day as UTC date.
  --github-wiki               Support output for GitHub Wiki. e.g. `general/2019-11-16.md` -> `slack-general-2019-11-16.md`
  --add-unique-message-id     Add unique identifier for a message. Set the time in the Time field to `<span id ="XXXX">21:34</span>`.
  --ignore-channel-login      Ignore channel login messages.
  -v, --version               Output the version number.
  -h, --help                  Output usage information.

Examples:
  $ slack-log2md -i ./logs -o ./dist -r

See also:
  https://github.com/akabekobeko/npm-slack-log2md
```

### Node.js API

#### slackLog2Md(src, dest, options)

Converts Slack log JSON in the specified workspace directory to Markdown.

Parameters:

|Parameter|Type|Default|Description|
|---|---|---|---|
|src|`String`||Directory path of log file exported from Slack.|
|dest|`String`||Directory path to output Markdown file converted from log. If a nonexistent directory is specified, the same location as `input` is selected.|
|options|`Options`|`{}`||

Options:

|Parameter|Type|Default|Description|
|---|---|---|---|
|report|`Boolean`|`false`|`true` to display the processing status of the tool to `stdout`.|
|groupingSameDayByUTC|`Boolean`|`false`|`true` if messages in the channel are grouped by the same day in UTC. If `false`, the group is the output log file unit.|
|githubWiki|`Boolean`|`false`|`true` if support output for GitHub Wiki. Single directory, all file names are unique, avoid conflicts with existing page names. e.g. `general/2019-11-16.md` -> `slack-general-2019-11-16.md`.|
|addUniqueMessageId|`Boolean`|`false`|Add unique identifier for a message. Set the time in the `Time` field to `<span id ="XXXX">21:34</span>`.|
|ignore.channelLogin|`Boolean`|`false`|Specifies the type of message to ignore.|

This package is ES Modules only. `slackLog2Md` is exported as both the default export and a named export.

Sample code:

```js
import slackLog2Md from "slack-log2md";

const options = {
  report: true,
  groupingSameDayByUTC: true,
  githubWiki: true,
  addUniqueMessageId: false,
  ignore: {
    channelLogin: true,
  },
};

slackLog2Md("./logs", "./dest", options).catch((err) => {
  console.error(err);
});
```

To load it from CommonJS, use the named export.

```js
const { slackLog2Md } = require("slack-log2md");
```

# Development

This repository is a monorepo using pnpm workspace.

|Directory|Description|
|---|---|
|[packages/slack-log2md](packages/slack-log2md)|The `slack-log2md` npm package.|
|[packages/examples](packages/examples)|Examples that refer to the local `slack-log2md`.|

[mise](https://mise.jdx.dev/) manages the versions of Node.js and pnpm. See [mise.toml](mise.toml).

```shell
$ mise install
$ pnpm install
```

Run the following scripts in the root directory.

|Script|Description|
|---|---|
|`pnpm test`|Run unit tests.|
|`pnpm run lint`|Check lint and format with [Biome](https://biomejs.dev/).|
|`pnpm run format`|Fix lint and format with Biome.|
|`pnpm run tsc`|Type check all packages without emitting files.|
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
1. Publish the package with `pnpm publish` in `packages/slack-log2md`. `README.md` and `LICENSE` in the root directory are copied to `packages/slack-log2md` when packing.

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

# ChangeLog

- [Releases](https://github.com/akabekobeko/npm-slack-log2md/releases)
- [CHANGELOG](CHANGELOG.md) (v1.5.0 or earlier)

# License

- [MIT](LICENSE.txt)
