import type { Channel } from "./channel.js";
import emoji from "./emoji.js";
import { getNameFromUser } from "./metadata.js";
import type { User } from "./user.js";

/** Data referenced when converting a message. */
export type Context = {
  /** Dictionary (id/channel) of the channels. */
  channels: Map<string, Channel>;
  /** Dictionary (id/user) of the users. */
  users: Map<string, User>;
};

/** Unicode code points of the skin tone modifier. e.g. `:skin-tone-2:` */
const SKIN_TONES: Record<string, number> = {
  "2": 0x1f3fb,
  "3": 0x1f3fc,
  "4": 0x1f3fd,
  "5": 0x1f3fe,
  "6": 0x1f3ff,
};

/**
 * Characters at which the URL linked automatically by GFM ends.
 * ASCII whitespace or `<`, others such as the full-width space are part of the URL.
 * The line separators are also the end, because they are converted to `<br>`.
 */
const URL_END = " \\t\\n\\v\\f\\r\\u2028\\u2029<";

/** Character reference of HTML, e.g. `&amp;` */
const CHAR_REF = "&#?[a-zA-Z0-9]+;";

/**
 * Character references at the end of the URL, they are excluded from the link by GFM.
 * e.g. `&gt;` of `&lt;https://example.com/&gt;`
 */
const TRAILING_CHAR_REFS = `(?:[?!.,:'"]|&[a-zA-Z0-9]+;)*(?:[${URL_END}]|$)`;

/**
 * `://` and `www.` of the URL to be prevented from being linked automatically by GFM.
 * In the linked URL, backslashes and character references are displayed as they are.
 */
const URL_TO_UNLINK = new RegExp(
  `(?::(?=//)|(?<=www)\\.)(?=[^${URL_END}]*(?:\\\\|${CHAR_REF}(?!${TRAILING_CHAR_REFS})))`,
  "g",
);

/**
 * Escape the special characters of Markdown so that they are displayed as they are.
 * `://` and `www.` of the URL containing the escaped characters or the character references of HTML are also escaped, so it is not linked.
 * Characters of HTML are not escaped, use it for the text in which they are already escaped.
 * @param text Text.
 * @returns Escaped text.
 */
export const escapeMarkdown = (text: string): string => {
  return text.replace(/[\\`*_[\]~$]/g, "\\$&").replace(URL_TO_UNLINK, "\\$&");
};

/**
 * Escape the plain text so that it is displayed as it is in Markdown and HTML.
 * Line breaks are converted to `<br>`, because the text is placed in a table cell.
 * @param text Plain text.
 * @returns Escaped text.
 */
export const escapeText = (text: string): string => {
  return escapeMarkdown(
    text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"),
  ).replace(/\r\n?|[\n\u2028\u2029]/g, "<br>");
};

/**
 * Escape the text placed in a cell of the Markdown table.
 * `|` is a delimiter of cells and line breaks are a delimiter of rows.
 * @param text Text of the cell.
 * @returns Escaped text.
 */
export const escapeTableCell = (text: string): string => {
  return text.replace(/\|/g, "\\|").replace(/\r\n?|[\n\u2028\u2029]/g, "<br>");
};

/**
 * Create the inline code. e.g. `<code>@user</code>`
 * It is the HTML tag, because consecutive code spans of Markdown are combined into one.
 * @param text Plain text.
 * @returns HTML text.
 */
const createCode = (text: string): string => {
  return `<code>${escapeText(text)}</code>`;
};

/**
 * Create the Markdown link.
 * @param url URL.
 * @param label Label, it must be escaped as Markdown. If omitted, the URL is displayed.
 * @returns Markdown text.
 */
export const createLink = (url: string, label = ""): string => {
  const dest = url.replace(
    /[\s()<>|\\]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")}`,
  );

  return label === "" || label === url ? `<${dest}>` : `[${label}](${dest})`;
};

/**
 * Get the text of the mention of the user. e.g. `@user`
 * @param id Identifier of the user.
 * @param context Data referenced when converting.
 * @param label Alternative name used when the user is not found.
 * @returns Plain text.
 */
export const getUserMention = (
  id: string,
  context: Context,
  label = "",
): string => {
  const user = context.users.get(id);
  const name = user ? getNameFromUser(user) : "";
  return `@${name || label || id}`;
};

/**
 * Create the mention of the user. e.g. `<code>@user</code>`
 * @param id Identifier of the user.
 * @param context Data referenced when converting.
 * @param label Alternative name used when the user is not found.
 * @returns HTML text.
 */
export const createUserMention = (
  id: string,
  context: Context,
  label = "",
): string => {
  return createCode(getUserMention(id, context, label));
};

/**
 * Get the text of the mention of the channel. e.g. `#channel`
 * @param id Identifier of the channel.
 * @param context Data referenced when converting.
 * @param label Alternative name used when the channel is not found.
 * @returns Plain text.
 */
export const getChannelMention = (
  id: string,
  context: Context,
  label = "",
): string => {
  const channel = context.channels.get(id);
  return `#${channel?.name || label || id}`;
};

/**
 * Create the mention of the channel. e.g. `<code>#channel</code>`
 * @param id Identifier of the channel.
 * @param context Data referenced when converting.
 * @param label Alternative name used when the channel is not found.
 * @returns HTML text.
 */
export const createChannelMention = (
  id: string,
  context: Context,
  label = "",
): string => {
  return createCode(getChannelMention(id, context, label));
};

/**
 * Get the text of the special mention. e.g. `@here`, `@channel`, `@everyone`, user group.
 * @param name Name of the target.
 * @returns Plain text.
 */
export const getSpecialMention = (name: string): string => {
  return `@${name.replace(/^@/, "")}`;
};

/**
 * Create the special mention. e.g. `<code>@here</code>`
 * @param name Name of the target.
 * @returns HTML text.
 */
export const createSpecialMention = (name: string): string => {
  return createCode(getSpecialMention(name));
};

/**
 * Get the Unicode characters of the Emoji.
 * @param name Name of the Emoji without colons. e.g. `flag-gb`
 * @returns Unicode characters. `undefined` if it is unknown, such as a custom Emoji.
 */
export const getEmoji = (name: string): string | undefined => {
  // On Slack `-` but the short name is `_`, e.g. `:flag-gb:` -> `:flag_gb:`
  for (const shortName of [`:${name}:`, `:${name.replace(/-/g, "_")}:`]) {
    const unicode = emoji.shortnameToUnicode(shortName);
    if (unicode !== shortName) {
      return unicode;
    }
  }

  return undefined;
};

/**
 * Replace Emoji to Unicode char. e.g. `:flag-gb:` -> `🇬🇧`, `:+1::skin-tone-2:` -> `👍🏻`.
 * @param text Text.
 * @returns Replaced text.
 */
export const replaceEmoji = (text: string): string => {
  return text.replace(
    /(?<!\d):([a-zA-Z0-9_+'-]+):(?::skin-tone-([2-6]):)?/g,
    (match, name: string, tone?: string) => {
      const unicode = getEmoji(name);
      if (!unicode) {
        return match;
      }

      return tone ? unicode + String.fromCodePoint(SKIN_TONES[tone]) : unicode;
    },
  );
};
