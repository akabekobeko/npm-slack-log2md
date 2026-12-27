# Examples for slack-log2md

These examples refer to the local `slack-log2md` in [packages/slack-log2md](../slack-log2md) by pnpm workspace.

## Installation

Run in the root directory of this repository.

```shell
$ pnpm install
```

## Usage

Each script specifies the directory that has `data` (input) and `dest` (output) by the first argument of `index.js` / `index.ts`.
`js` is JavaScript. `ts` is TypeScript running on Node.js directly. Both are ES Modules.
All scripts build the local `slack-log2md` before running.

|Script|Input|Output|
|---|---|---|
|`pnpm run sample:js`, `pnpm run sample:ts`|`sample/data`|`sample/dest`|
|`pnpm run work:js`, `pnpm run work:ts`|`work/data`|`work/dest`|

### sample

Convert the sample data in this repository.

```shell
$ pnpm run sample:js
$ pnpm run sample:ts
```

### work

Convert any data, e.g. the log exported from your Slack workspace.
Put `channels.json`, `users.json` and the channel directories in `work/data`, then run the script.

```shell
$ pnpm run work:js
$ pnpm run work:ts
```

Files in `work/data` and `work/dest` are ignored by Git.

## License

MIT
