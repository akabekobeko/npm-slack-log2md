import {
  type Context,
  createChannelMention,
  createLink,
  createSpecialMention,
  createUserMention,
  escapeText,
  getEmoji,
  replaceEmoji,
} from "./inline.js";
import mrkdwnToMarkdown from "./mrkdwn.js";

/**
 * Block of the Block Kit. It has a lot of properties depending on `type`.
 * @see https://docs.slack.dev/reference/block-kit/blocks
 */
export type Block = {
  /** Type of block. e.g. `rich_text`, `section`. */
  type: string;
  [key: string]: any;
};

/** Item of the list. */
type ListItem = {
  /** Depth of the nest, starting from `0`. */
  indent: number;
  /** HTML tag of the list. */
  tag: "ul" | "ol";
  /** Number of the first item for the ordered list. */
  start: number;
  /** Content of the item. */
  html: string;
};

/** HTML tags displayed as a block, line breaks are not required before and after them. */
const BLOCK_TAGS = "ul|ol|blockquote|pre|hr";
const STARTS_WITH_BLOCK = new RegExp(`^<(${BLOCK_TAGS})[ >]`);
const ENDS_WITH_BLOCK = new RegExp(`<(/(${BLOCK_TAGS})|hr)>$`);

/**
 * Join the contents with the line break.
 * @param parts Contents.
 * @returns Joined content.
 */
const joinLines = (parts: string[]): string => {
  let result = "";
  for (const part of parts) {
    if (part === "") {
      continue;
    }

    if (ENDS_WITH_BLOCK.test(result)) {
      result += part;
    } else if (STARTS_WITH_BLOCK.test(part)) {
      // The line break at the end is unnecessary because the block breaks the line
      result = result.replace(/<br>$/, "") + part;
    } else {
      result += result === "" ? part : `<br>${part}`;
    }
  }

  return result;
};

/**
 * Apply the style of the rich text element.
 * @param html Content.
 * @param style Style.
 * @returns Styled content.
 */
const applyStyle = (html: string, style: any): string => {
  if (!style || html === "") {
    return html;
  }

  if (style.code) {
    html = `<code>${html}</code>`;
  }

  if (style.bold) {
    html = `<strong>${html}</strong>`;
  }

  if (style.italic) {
    html = `<em>${html}</em>`;
  }

  if (style.strike) {
    html = `<del>${html}</del>`;
  }

  return html;
};

/**
 * Convert the Emoji element of the rich text.
 * @param element Element.
 * @returns Unicode characters, or `:name:` if it is a custom Emoji.
 */
const convertEmoji = (element: any): string => {
  // e.g. `1f44d-1f3fb`
  if (typeof element.unicode === "string") {
    const codePoints = element.unicode
      .split("-")
      .map((value: string) => Number.parseInt(value, 16));
    if (codePoints.every((value: number) => Number.isInteger(value))) {
      try {
        // The code points are not limited to the Emoji, e.g. `3c` is `<`
        return escapeText(String.fromCodePoint(...codePoints));
      } catch {
        // Invalid code point, so get it from the name
      }
    }
  }

  const name = String(element.name ?? "");
  return getEmoji(name) ?? escapeText(`:${name}:`);
};

/**
 * Convert the inline element of the rich text.
 * @param element Element.
 * @param context Data referenced when converting.
 * @returns Markdown text.
 * @see https://docs.slack.dev/reference/block-kit/blocks/rich-text-block
 */
const convertInlineElement = (element: any, context: Context): string => {
  switch (element?.type) {
    case "text":
      return applyStyle(escapeText(String(element.text ?? "")), element.style);

    case "link":
    case "message_mention": {
      const url = String(element.url ?? "");
      const text = escapeText(String(element.text ?? ""));
      const link = url === "" ? text : createLink(url, text);
      return applyStyle(link, element.style);
    }

    case "user":
      return createUserMention(String(element.user_id ?? ""), context);

    case "channel":
      return createChannelMention(String(element.channel_id ?? ""), context);

    case "usergroup":
      return createSpecialMention(String(element.usergroup_id ?? ""));

    case "broadcast":
      return createSpecialMention(String(element.range ?? ""));

    case "emoji":
      return convertEmoji(element);

    case "date":
      return escapeText(String(element.fallback ?? ""));

    case "color":
      return escapeText(String(element.value ?? ""));

    default:
      // Unknown element, display the text if it has
      if (typeof element?.text === "string") {
        return escapeText(element.text);
      }

      return typeof element?.url === "string" ? createLink(element.url) : "";
  }
};

/**
 * Check whether the styles of the rich text elements are the same.
 * @param a Style.
 * @param b Style.
 * @returns `true` if they are the same.
 */
const isSameStyle = (a: any, b: any): boolean => {
  return ["code", "bold", "italic", "strike"].every(
    (key) => !!a?.[key] === !!b?.[key],
  );
};

/**
 * Merge the consecutive text elements of the same style into one.
 * The escape depends on the following characters, so the text split into the elements must be escaped at once.
 * e.g. `http://localhost/get` and `_user`
 * @param elements Elements.
 * @returns Merged elements.
 */
const mergeTextElements = (elements: any[]): any[] => {
  const merged: any[] = [];
  for (const element of elements) {
    const last = merged[merged.length - 1];
    if (
      element?.type === "text" &&
      last?.type === "text" &&
      isSameStyle(element.style, last.style)
    ) {
      merged[merged.length - 1] = {
        ...last,
        text: String(last.text ?? "") + String(element.text ?? ""),
      };
    } else {
      merged.push(element);
    }
  }

  return merged;
};

/**
 * Convert the inline elements of the rich text.
 * @param elements Elements.
 * @param context Data referenced when converting.
 * @returns Markdown text.
 */
const convertInlineElements = (elements: any, context: Context): string => {
  if (!Array.isArray(elements)) {
    return "";
  }

  return mergeTextElements(elements)
    .map((element) => convertInlineElement(element, context))
    .join("");
};

/**
 * Convert the items of the lists to the nested HTML list.
 * @param items Items.
 * @returns HTML text.
 */
const convertListItems = (items: ListItem[]): string => {
  // `next` is the number of the next item in the ordered list
  const stack: { indent: number; tag: string; next: number }[] = [];
  let html = "";
  const close = () => {
    html += `</li></${stack.pop()?.tag}>`;
  };

  for (const item of items) {
    while (0 < stack.length && item.indent < stack[stack.length - 1].indent) {
      close();
    }

    const top = stack[stack.length - 1];
    if (top && top.indent === item.indent) {
      if (top.tag === item.tag) {
        html += "</li>";
      } else {
        close();
      }
    }

    // A nested list is placed in the item of the parent list
    let current = stack[stack.length - 1];
    if (!current || current.indent < item.indent) {
      html +=
        item.tag === "ol" && 1 < item.start
          ? `<ol start="${item.start}">`
          : `<${item.tag}>`;
      current = { indent: item.indent, tag: item.tag, next: item.start };
      stack.push(current);
    }

    // The list resumed after the nested list has its own number, it may be discontinuous
    html +=
      item.tag === "ol" && item.start !== current.next
        ? `<li value="${item.start}">${item.html}`
        : `<li>${item.html}`;
    current.next = item.start + 1;
  }

  while (0 < stack.length) {
    close();
  }

  return html;
};

/**
 * Convert the rich text block.
 * @param block Block.
 * @param context Data referenced when converting.
 * @returns Markdown text.
 */
const convertRichText = (block: Block, context: Context): string => {
  if (!Array.isArray(block.elements)) {
    return "";
  }

  const parts: string[] = [];
  let listItems: ListItem[] = [];
  const flushList = () => {
    if (0 < listItems.length) {
      parts.push(convertListItems(listItems));
      listItems = [];
    }
  };

  for (const element of block.elements) {
    // The lists are divided by the indent, so the consecutive lists are combined into one
    if (element?.type === "rich_text_list") {
      const sections = Array.isArray(element.elements) ? element.elements : [];
      sections.forEach((section: any, index: number) => {
        listItems.push({
          indent: Number(element.indent) || 0,
          tag: element.style === "ordered" ? "ol" : "ul",
          start: (Number(element.offset) || 0) + index + 1,
          html: convertInlineElements(section?.elements, context),
        });
      });
      continue;
    }

    flushList();

    const html = convertInlineElements(element?.elements, context);
    switch (element?.type) {
      case "rich_text_quote":
        parts.push(`<blockquote>${html}</blockquote>`);
        break;

      case "rich_text_preformatted":
        parts.push(`<pre>${html}</pre>`);
        break;

      default:
        parts.push(html);
        break;
    }
  }

  flushList();
  return joinLines(parts);
};

/**
 * Convert the text object.
 * @param obj Text object or string.
 * @param context Data referenced when converting.
 * @returns Markdown text.
 * @see https://docs.slack.dev/reference/block-kit/composition-objects/text-object
 */
const convertTextObject = (obj: any, context: Context): string => {
  if (typeof obj === "string") {
    return mrkdwnToMarkdown(obj, context);
  }

  if (typeof obj?.text !== "string") {
    return "";
  }

  return obj.type === "mrkdwn"
    ? mrkdwnToMarkdown(obj.text, context)
    : escapeText(replaceEmoji(obj.text));
};

/**
 * Convert the block.
 * @param block Block.
 * @param context Data referenced when converting.
 * @returns Markdown text. Empty string if the block is not supported.
 */
const convertBlock = (block: Block, context: Context): string => {
  switch (block?.type) {
    case "rich_text":
      return convertRichText(block, context);

    case "section": {
      const fields = Array.isArray(block.fields) ? block.fields : [];
      return joinLines([
        convertTextObject(block.text, context),
        ...fields.map((field: any) => convertTextObject(field, context)),
      ]);
    }

    case "header": {
      const text = convertTextObject(block.text, context);
      return text === "" ? "" : `<strong>${text}</strong>`;
    }

    case "context": {
      const elements = Array.isArray(block.elements) ? block.elements : [];
      return elements
        .map((element: any) => convertTextObject(element, context))
        .filter((text: string) => text !== "")
        .join(" ");
    }

    case "divider":
      return "<hr>";

    case "image": {
      const url = block.image_url ?? block.slack_file?.url;
      if (typeof url !== "string") {
        return "";
      }

      const title = convertTextObject(block.title, context);
      return createLink(url, title || escapeText(String(block.alt_text ?? "")));
    }

    case "actions": {
      // Only the link button is meaningful as a log
      const elements = Array.isArray(block.elements) ? block.elements : [];
      return elements
        .filter((element: any) => typeof element?.url === "string")
        .map((element: any) =>
          createLink(element.url, convertTextObject(element.text, context)),
        )
        .join(" ");
    }

    default:
      return "";
  }
};

/**
 * Convert the blocks (Block Kit) of the message to Markdown for a table cell.
 * @param blocks Blocks.
 * @param context Data referenced when converting.
 * @returns Markdown text. Empty string if there is no supported block.
 */
const blocksToMarkdown = (blocks: Block[], context: Context): string => {
  return joinLines(blocks.map((block) => convertBlock(block, context)));
};

export default blocksToMarkdown;
