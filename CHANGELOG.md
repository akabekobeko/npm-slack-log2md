# ChangeLog

Release notes after v1.5.0 are published in [Releases](https://github.com/akabekobeko/npm-slack-log2md/releases). This file is no longer updated after the next release.

## Unreleased

### Breaking Changes

- Requires Node.js 24 or later [#42](https://github.com/akabekobeko/npm-slack-log2md/issues/42)
- Migrate to ES Modules and drop CommonJS [#51](https://github.com/akabekobeko/npm-slack-log2md/issues/51)
  - Use `import slackLog2Md from "slack-log2md"`
  - `require("slack-log2md")` no longer returns the function. Use `const { slackLog2Md } = require("slack-log2md")`

### Changes

- Review dependencies [#44](https://github.com/akabekobeko/npm-slack-log2md/issues/44)
  - Replace `commander` with `util.parseArgs` of Node.js
  - Update `emoji-toolkit` to v11
  - The CLI exits with code `1` when the conversion fails
  - The CLI rejects positional arguments

## v1.5.0

### Changes

- Omit the `./` at the beginning of the relative path [#36](https://github.com/akabekobeko/npm-slack-log2md/issues/36)

## v1.4.0

### Changes

- Add UTC notation to the header of the Time column [#32](https://github.com/akabekobeko/npm-slack-log2md/issues/32)
- Add unique identifier for a message [#31](https://github.com/akabekobeko/npm-slack-log2md/issues/31)

## v1.3.0

### Changes

- Support GitHub Wiki [#29](https://github.com/akabekobeko/npm-slack-log2md/issues/29)

## v1.2.0

### Changes

- Support the files [#21](https://github.com/akabekobeko/npm-slack-log2md/issues/21)
- Support the attachments [#20](https://github.com/akabekobeko/npm-slack-log2md/issues/20)

## v1.1.0

### Changes

Added options to support these features. See README or CLI help for details.

- Exclude a channel_login [#26](https://github.com/akabekobeko/npm-slack-log2md/issues/26)
- Output Markdown in UTC date/time units [#25](https://github.com/akabekobeko/npm-slack-log2md/issues/25)

## v1.0.3

### Changes

- Support the code block [#23](https://github.com/akabekobeko/npm-slack-log2md/issues/23)
- Support the blockquote [#22](https://github.com/akabekobeko/npm-slack-log2md/issues/22)

## v1.0.2

### Changes

- Generate log index markdown [#15](https://github.com/akabekobeko/npm-slack-log2md/issues/15)
- Emoji support [#10](https://github.com/akabekobeko/npm-slack-log2md/issues/10)

### Fixes

- The channel in the message is not replaced [#17](https://github.com/akabekobeko/npm-slack-log2md/issues/17)
- User in the message is always the speaker [#16](https://github.com/akabekobeko/npm-slack-log2md/issues/16)

## v1.0.1

### Changes

- User information in the message takes precedence over `user_profile` [#13](https://github.com/akabekobeko/npm-slack-log2md/issues/13)
- Change user image from 24 to 72 [#12](https://github.com/akabekobeko/npm-slack-log2md/issues/12)
- Support Slack bot image [#11](https://github.com/akabekobeko/npm-slack-log2md/issues/11)
- Change the order of user name evaluation [#9](https://github.com/akabekobeko/npm-slack-log2md/issues/9)
- Separate messages table columns [#7](https://github.com/akabekobeko/npm-slack-log2md/issues/7)

### Fixes

- Crash on user parse [#8](https://github.com/akabekobeko/npm-slack-log2md/issues/8)

## v1.0.0

- First release
