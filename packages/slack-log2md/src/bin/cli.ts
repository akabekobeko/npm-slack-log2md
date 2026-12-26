import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import slackLog2Md from "../lib/index.js";

/** Usage of command line interface. */
const usage = `Usage: slack-log2md [options]

Slack log file (JSON) to Markdown file.

Options:
  -i, --input <Path>          Directory path of the JSON file exported from Slack.
  -o, --output <Path>         Directory path to output Markdown file converted from JSON.
  -r, --report                Display the process reports, default is disable.
  --grouping-same-day-by-utc  Output Markdown grouped on the same day as UTC date.
  --github-wiki               Support output for GitHub Wiki. e.g. \`general/2019-11-16.md\` -> \`slack-general-2019-11-16.md\`
  --add-unique-message-id     Add unique identifier for a message. Set the time in the Time field to \`<span id ="XXXX">21:34</span>\`.
  --ignore-channel-login      Ignore channel login messages.
  -v, --version               Output the version number.
  -h, --help                  Output usage information.

Examples:
  $ slack-log2md -i ./logs -o ./dist -r

See also:
  https://github.com/akabekobeko/npm-slack-log2md`;

/**
 * Options of command line interface.
 * An option that is not declared here is an error.
 */
const optionsConfig = {
  input: { type: "string", short: "i" },
  output: { type: "string", short: "o" },
  report: { type: "boolean", short: "r" },
  "grouping-same-day-by-utc": { type: "boolean" },
  "github-wiki": { type: "boolean" },
  "add-unique-message-id": { type: "boolean" },
  "ignore-channel-login": { type: "boolean" },
  version: { type: "boolean", short: "v" },
  help: { type: "boolean", short: "h" },
} as const;

/**
 * Read the version of this package from `package.json`.
 * @returns Version.
 */
const readVersion = (): string => {
  const url = new URL("../../package.json", import.meta.url);
  return JSON.parse(readFileSync(url, "utf8")).version;
};

/**
 * Parse the arguments of command line interface.
 * @param argv Arguments of command line interface.
 * @returns Parsed options.
 * @throws If an unknown option or an invalid value is specified.
 */
export const parseArgv = (argv: string[]) => {
  const { values } = parseArgs({
    args: argv.slice(2),
    options: optionsConfig,
    strict: true,
    allowPositionals: false,
  });

  return {
    input: values.input,
    output: values.output,
    report: !!values.report,
    groupingSameDayByUTC: !!values["grouping-same-day-by-utc"],
    githubWiki: !!values["github-wiki"],
    addUniqueMessageId: !!values["add-unique-message-id"],
    ignore: {
      channelLogin: !!values["ignore-channel-login"],
    },
    version: !!values.version,
    // Print help if there are no arguments
    help: !!values.help || argv.length < 3,
  };
};

/**
 * Run the tool based on command line arguments.
 * @param argv Arguments of command line interface.
 */
const exec = async (argv: string[]): Promise<void> => {
  const { help, version, input, output, ...options } = parseArgv(argv);
  if (help) {
    console.log(usage);
    return;
  }

  if (version) {
    console.log(readVersion());
    return;
  }

  if (input === undefined) {
    throw new Error("--input is required.");
  }

  // If the output destination is not specified, set it to the same as input
  return slackLog2Md(input, output ?? input, options);
};

export default exec;
