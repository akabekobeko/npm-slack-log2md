import blocksToMarkdown from "./blocks.js";
import type { Channel } from "./channel.js";
import {
  type Context,
  createImage,
  createLink,
  escapeTableCell,
  escapeText,
} from "./inline.js";
import type { Attachement, File, Message } from "./message.js";
import getMetadata, { unescapeStr } from "./metadata.js";
import mrkdwnToMarkdown from "./mrkdwn.js";
import type { User } from "./user.js";

/** Options of Markdown. */
export type MarkdownOptions = {
  /** Add unique identifier for a message. Set the time in the Time field to `<span id ="XXXX">21:34</span>`. */
  addUniqueMessageId: boolean;
};

/**
 * Create the markdown of file links.
 * @param files An attached files for message.
 * @returns Markdown text. Empty string if file does not exist.
 */
const createFileLinks = (files: File[]): string => {
  return (
    files
      // Hidden or deleted files do not have a link
      .filter((file) => file.permalink !== "")
      .map((file) => {
        const url = unescapeStr(file.permalink);
        return createLink(url, escapeText(file.title || file.name));
      })
      .join("<br>")
  );
};

/**
 * Create the markdown of an attachement.
 * @param attachement Attachement.
 * @param context Data referenced when converting.
 * @returns Markdown text.
 */
const createAttachementValue = (
  attachement: Attachement,
  context: Context,
): string => {
  const lines: string[] = [];
  if (attachement.authorName) {
    lines.push(`<strong>${escapeText(attachement.authorName)}</strong>`);
  }

  if (attachement.title) {
    const title = escapeText(attachement.title);
    lines.push(
      attachement.titleLink ? createLink(attachement.titleLink, title) : title,
    );
  }

  // `blocks` is the structured body, `text` is markdown
  const body =
    blocksToMarkdown(attachement.blocks, context) ||
    mrkdwnToMarkdown(attachement.text, context);
  if (body !== "") {
    lines.push(body);
  } else if (attachement.fallback && !attachement.title) {
    // `fallback` is plain text, but escaped the backslash and may contain the link of mrkdwn
    lines.push(mrkdwnToMarkdown(unescapeStr(attachement.fallback), context));
  }

  for (const field of attachement.fields) {
    const value = mrkdwnToMarkdown(field.value, context);
    lines.push(
      field.title
        ? `<strong>${escapeText(field.title)}</strong>: ${value}`
        : value,
    );
  }

  const pretext = mrkdwnToMarkdown(attachement.pretext, context);
  return lines.length === 0
    ? pretext
    : `${pretext}<blockquote>${lines.join("<br>")}</blockquote>`;
};

/**
 * Create an attachement text.
 * @param attachements Attachements.
 * @param context Data referenced when converting.
 * @returns Markdown text.
 */
const createAttachement = (
  attachements: Attachement[],
  context: Context,
): string => {
  return attachements
    .map((attachement) => createAttachementValue(attachement, context))
    .filter((text) => text !== "")
    .join("<br>");
};

/**
 * Create the markdown.of the message table body.
 * @param message Message.
 * @param context Data referenced when converting.
 * @returns Header markdown.
 */
const createBody = (message: Message, context: Context): string => {
  // `blocks` is the structured body, `text` is its plain representation and the only body in the old log
  const body =
    blocksToMarkdown(message.blocks, context) ||
    mrkdwnToMarkdown(message.text, context);

  return [
    body,
    createFileLinks(message.files),
    createAttachement(message.attachments, context),
  ]
    .filter((text) => text !== "")
    .join("<br>");
};

/**
 * Convert the messages to markdown text.
 * Messages are output as a `<table>`. Because <table> is easier to handle than `<ul>`.
 * e.g. `|Time|Icon|Name|Message|\n|---|---|---|---|\n|18:42|![](https://example.com/test/72.png)|User Name|Message|\n ...`
 * @param messages Messages
 * @param channels Channels
 * @param users Users
 * @param options Options
 * @returns Markdown text.
 */
const messagesToMarkdown = (
  messages: Message[],
  channels: Map<string, Channel>,
  users: Map<string, User>,
  options: MarkdownOptions,
): string => {
  const context: Context = { channels, users };
  let md = "|Time (UTC)|Icon|Name|Message|\n|---|---|---|---|\n";
  for (const message of messages) {
    const metadata = getMetadata(message, users);
    const { time, imageURL } = metadata;
    // `ts` is the number, but it is output as the attribute of HTML
    const id = metadata.id.replace(/[^\w.-]/g, "");
    const username = escapeTableCell(escapeText(metadata.username));
    const image = createImage(imageURL);
    const body = escapeTableCell(createBody(message, context));
    if (options.addUniqueMessageId) {
      md += `|<span id="${id}">${time}</span>|${image}|${username}|${body}|\n`;
    } else {
      md += `|${time}|${image}|${username}|${body}|\n`;
    }
  }

  return md;
};

export default messagesToMarkdown;
