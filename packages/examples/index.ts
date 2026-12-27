import slackLog2Md, { type Options } from "slack-log2md";

// Directory with `data` (input) and `dest` (output): `sample` or `work`.
const target = process.argv[2] ?? "sample";
if (target !== "sample" && target !== "work") {
  console.error(`Unknown target "${target}". Specify "sample" or "work".`);
  process.exit(1);
}

const options: Options = {
  report: true,
  groupingSameDayByUTC: true,
  githubWiki: false,
  ignore: {
    channelLogin: true,
  },
};

slackLog2Md(`./${target}/data`, `./${target}/dest`, options).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
