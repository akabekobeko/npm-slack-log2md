import {
  type Context,
  createChannelMention,
  createLink,
  createSpecialMention,
  createUserMention,
  replaceEmoji,
} from "./inline.js";

/**
 * Convert the special mention and command. e.g. `<!here>`, `<!subteam^ID|@name>`, `<!date^...|fallback>`
 * @param target Target without `!`.
 * @param label Label.
 * @returns Markdown text. `undefined` if it is not supported.
 */
const convertSpecial = (target: string, label: string): string | undefined => {
  if (target === "here" || target === "channel" || target === "everyone") {
    return createSpecialMention(target);
  }

  if (target.startsWith("subteam^")) {
    return createSpecialMention(label || target.slice("subteam^".length));
  }

  if (target.startsWith("date^")) {
    return label || undefined;
  }

  return undefined;
};

/**
 * Convert the text enclosed in `<>` of the mrkdwn. Mention, link and so on.
 * e.g. `<@USERID>`, `<#CHANNELID|name>`, `<!here>`, `<https://example.com|Label>`
 * @param text Text.
 * @param context Data referenced when converting.
 * @returns Replaced text.
 */
const replaceAngleBrackets = (text: string, context: Context): string => {
  return text.replace(/<([^<>\n]+)>/g, (_, inner: string) => {
    const index = inner.indexOf("|");
    const target = index < 0 ? inner : inner.slice(0, index);
    const label = index < 0 ? "" : inner.slice(index + 1);

    if (/^@[A-Z0-9]+$/.test(target)) {
      return createUserMention(target.slice(1), context, label);
    }

    if (/^#[A-Z0-9]+$/.test(target)) {
      return createChannelMention(target.slice(1), context, label);
    }

    if (target.startsWith("!")) {
      const special = convertSpecial(target.slice(1), label);
      if (special !== undefined) {
        return special;
      }
    } else if (/^[a-z][a-z0-9+.-]*:\S/i.test(target)) {
      return createLink(target, label.replace(/[[\]]/g, "\\$&"));
    }

    // Not the markup of Slack, so display it as it is. e.g. `<!doctype html>`
    return `&lt;${inner}&gt;`;
  });
};

/**
 * Replace `&gt; Text` to `<blockquote>Text</blockquote>`.
 * Slack quotes are written with `>`. But in JSON this is escaped to become a character reference `&gt;`.
 * @param text Text.
 * @returns Replaced text.
 */
const replaceBlockquote = (text: string): string => {
  return text.replace(/(^&gt; ?[^\n]+\n*)+/gm, (match) => {
    const str = match.replace(/\n$/gm, "").replace(/^&gt; ?/gm, "");
    return `<blockquote>${str}</blockquote>`;
  });
};

/**
 * Characters that can be placed before and after the bold and strikethrough.
 * These must be separated from the word, e.g. `2*3*4` is not bold.
 */
const BEFORE_STYLE = "(^|[\\s([{>、。「『（])";
const AFTER_STYLE = "(?=$|[\\s)\\]}<.,:;!?、。」』）])";

/**
 * Replace the bold (`*text*`) and the strikethrough (`~text~`) to HTML tags.
 * In Markdown `*text*` is italic, so it must be converted. The italic (`_text_`) is the same as Markdown.
 * @param text Text.
 * @returns Replaced text.
 */
const replaceStyle = (text: string): string => {
  const replace = (target: string, mark: string, tag: string): string => {
    const regexp = new RegExp(
      `${BEFORE_STYLE}${mark}(?=\\S)([^${mark}\\n]*?\\S)${mark}${AFTER_STYLE}`,
      "gm",
    );
    return target.replace(regexp, `$1<${tag}>$2</${tag}>`);
  };

  // The inline code is odd-numbered, it is not styled
  return text
    .split(/(`[^`\n]+`)/)
    .map((part, index) =>
      index % 2 === 1
        ? part
        : replace(replace(part, "\\*", "strong"), "~", "del"),
    )
    .join("");
};

/**
 * Convert the mrkdwn (Text formatting of Slack) to Markdown for a table cell.
 * It is used for `text` of the message, the attachment and the text object of the block.
 * @param text Text of mrkdwn.
 * @param context Data referenced when converting.
 * @returns Markdown text.
 * @see https://docs.slack.dev/messaging/formatting-message-text
 */
const mrkdwnToMarkdown = (text: string, context: Context): string => {
  // The code block is odd-numbered, e.g. "Text ```Code``` Text"
  const parts = replaceAngleBrackets(
    text.replace(/\r\n?|[\u2028\u2029]/g, "\n"),
    context,
  ).split("```");
  const hasUnclosed = parts.length % 2 === 0;

  return parts
    .map((part, index) => {
      const isCode =
        index % 2 === 1 && !(hasUnclosed && index === parts.length - 1);
      if (isCode) {
        return `<pre>${part.replace(/^\n|\n$/g, "")}</pre>`;
      }

      const body = replaceBlockquote(replaceStyle(replaceEmoji(part)));
      return hasUnclosed && index === parts.length - 1 ? `\`\`\`${body}` : body;
    })
    .join("")
    .replace(/\n/g, "<br>");
};

export default mrkdwnToMarkdown;
