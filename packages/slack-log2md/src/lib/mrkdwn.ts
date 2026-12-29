import {
  type Context,
  createChannelMention,
  createLink,
  createSpecialMention,
  createUserMention,
  escapeMarkdown,
  escapeUrls,
  getChannelMention,
  getSpecialMention,
  getUserMention,
  replaceEmoji,
} from "./inline.js";

/** Markup enclosed in `<>` of the mrkdwn. */
type Markup =
  | { type: "user" | "channel"; id: string; label: string }
  | { type: "special"; name: string }
  | { type: "text"; text: string }
  | { type: "link"; url: string; label: string };

/**
 * Parse the special mention and command. e.g. `<!here>`, `<!subteam^ID|@name>`, `<!date^...|fallback>`
 * @param target Target without `!`.
 * @param label Label.
 * @returns Markup. `undefined` if it is not supported.
 */
const parseSpecial = (target: string, label: string): Markup | undefined => {
  if (target === "here" || target === "channel" || target === "everyone") {
    return { type: "special", name: target };
  }

  if (target.startsWith("subteam^")) {
    return {
      type: "special",
      name: label || target.slice("subteam^".length),
    };
  }

  if (target.startsWith("date^") && label !== "") {
    return { type: "text", text: label };
  }

  return undefined;
};

/**
 * Parse the text enclosed in `<>` of the mrkdwn. Mention, link and so on.
 * e.g. `<@USERID>`, `<#CHANNELID|name>`, `<!here>`, `<https://example.com|Label>`
 * @param inner Text in `<>`.
 * @returns Markup. `undefined` if it is not the markup of Slack, e.g. `<!doctype html>`
 */
const parseMarkup = (inner: string): Markup | undefined => {
  const index = inner.indexOf("|");
  const target = index < 0 ? inner : inner.slice(0, index);
  const label = index < 0 ? "" : inner.slice(index + 1);

  if (/^@[A-Z0-9]+$/.test(target)) {
    return { type: "user", id: target.slice(1), label };
  }

  if (/^#[A-Z0-9]+$/.test(target)) {
    return { type: "channel", id: target.slice(1), label };
  }

  if (target.startsWith("!")) {
    return parseSpecial(target.slice(1), label);
  }

  return /^[a-z][a-z0-9+.-]*:\S/i.test(target)
    ? { type: "link", url: target, label }
    : undefined;
};

/**
 * Escape the characters of HTML in the name of the mention displayed in the code.
 * The name of the user and the channel is not escaped, but the label in the text is already escaped by Slack.
 * @param text Text of the mention.
 * @returns Escaped text.
 */
const escapeCodeMention = (text: string): string => {
  return text
    .replace(/&(?!#?[a-zA-Z0-9]+;)/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
};

/**
 * Replace the markups enclosed in `<>` of the mrkdwn.
 * `<` other than the markup and the characters of the Markdown link are escaped, they are not the HTML tag and the link in Slack.
 * @param text Text.
 * @param context Data referenced when converting.
 * @param isCode `true` if the text is a code. The markups are replaced to the plain text as displayed in Slack.
 * @returns Replaced text.
 */
const replaceMarkups = (
  text: string,
  context: Context,
  isCode: boolean,
): string => {
  // The code is escaped by `escapeMarkdown` after replacing
  const escapeLink = (str: string): string => {
    return isCode ? str : str.replace(/[\\[\]]/g, "\\$&");
  };

  // The URL in the text is linked automatically, so the escaped one is prevented from being linked
  const escapePlain = (str: string): string => {
    const escaped = escapeLink(str.replace(/</g, "&lt;"));
    return isCode ? escaped : escapeUrls(escaped);
  };

  const replaceMarkup = (inner: string): string => {
    const markup = parseMarkup(inner);
    switch (markup?.type) {
      case "user":
        return isCode
          ? escapeCodeMention(getUserMention(markup.id, context, markup.label))
          : createUserMention(markup.id, context, markup.label);

      case "channel":
        return isCode
          ? escapeCodeMention(
              getChannelMention(markup.id, context, markup.label),
            )
          : createChannelMention(markup.id, context, markup.label);

      case "special":
        return isCode
          ? getSpecialMention(markup.name)
          : createSpecialMention(markup.name);

      case "text":
        return escapePlain(markup.text);

      case "link":
        return isCode
          ? markup.label || markup.url
          : createLink(markup.url, escapeLink(markup.label));

      default:
        // Not the markup of Slack, so display it as it is
        return `&lt;${escapePlain(inner)}&gt;`;
    }
  };

  let result = "";
  let index = 0;
  for (const match of text.matchAll(/<([^<>\n]+)>/g)) {
    result += escapePlain(text.slice(index, match.index));
    result += replaceMarkup(match[1]);
    index = match.index + match[0].length;
  }

  return result + escapePlain(text.slice(index));
};

/**
 * Convert the content of the code. It is displayed as it is, without Emoji and styles.
 * @param text Content of the code. Characters of HTML are escaped by Slack.
 * @param context Data referenced when converting.
 * @returns Escaped text.
 */
const convertCode = (text: string, context: Context): string => {
  return escapeMarkdown(replaceMarkups(text, context, true));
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
const AFTER_STYLE = "(?=$|[\\s)\\]}<.,:;!?\\\\、。」』）])";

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

  return replace(replace(text, "\\*", "strong"), "~", "del");
};

/**
 * Convert the text other than the code block.
 * @param text Text.
 * @param context Data referenced when converting.
 * @returns Markdown text.
 */
const convertText = (text: string, context: Context): string => {
  // Replace the inline codes with placeholders (Private use character), because the quote and the style span them
  const codes: string[] = [];
  const body = text.replace(/`([^`\n]+)`/g, (_, code: string) => {
    codes.push(`<code>${convertCode(code, context)}</code>`);
    return `\uE000${codes.length - 1}\uE000`;
  });

  return replaceBlockquote(
    replaceStyle(replaceEmoji(replaceMarkups(body, context, false))),
  ).replace(/\uE000(\d+)\uE000/g, (_, index: string) => codes[Number(index)]);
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
  const parts = text.replace(/\r\n?|[\u2028\u2029]/g, "\n").split("```");
  const hasUnclosed = parts.length % 2 === 0;

  return parts
    .map((part, index) => {
      const isLast = index === parts.length - 1;
      if (index % 2 === 1 && !(hasUnclosed && isLast)) {
        const code = convertCode(part.replace(/^\n|\n$/g, ""), context);
        return `<pre>${code}</pre>`;
      }

      const body = convertText(part, context);
      return hasUnclosed && isLast ? `\\\`\\\`\\\`${body}` : body;
    })
    .join("")
    .replace(/\n/g, "<br>");
};

export default mrkdwnToMarkdown;
