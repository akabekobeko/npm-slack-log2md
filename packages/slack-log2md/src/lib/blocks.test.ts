import { describe, expect, test } from "vitest";
import blocksToMarkdown, { type Block } from "./blocks.js";
import parseChannel from "./channel.js";
import type { Context } from "./inline.js";
import parseUser from "./user.js";

const context: Context = {
  channels: new Map([
    ["C1", parseChannel({ id: "C1", name: "general", purpose: {}, topic: {} })],
  ]),
  users: new Map([
    ["U1", parseUser({ id: "U1", profile: { display_name: "alice" } })],
  ]),
};

/**
 * Create the rich text block.
 * @param elements Elements of the block. e.g. `rich_text_section`
 * @returns Block.
 */
const richText = (...elements: any[]): Block => {
  return { type: "rich_text", elements };
};

/**
 * Create the rich text section.
 * @param elements Inline elements.
 * @returns Section.
 */
const section = (...elements: any[]) => {
  return { type: "rich_text_section", elements };
};

/**
 * Create the text element.
 * @param text Text.
 * @param style Style.
 * @returns Element.
 */
const text = (text: string, style?: any) => {
  return style ? { type: "text", text, style } : { type: "text", text };
};

describe("blocksToMarkdown", () => {
  describe("rich_text", () => {
    test("Text", () => {
      const blocks = [richText(section(text("A\nB\r\nC")))];
      expect(blocksToMarkdown(blocks, context)).toBe("A<br>B<br>C");
    });

    test("Escape the plain text", () => {
      const blocks = [
        richText(section(text("*a* _b_ `c` ~d~ [e] <f> & \\ $"))),
      ];
      expect(blocksToMarkdown(blocks, context)).toBe(
        "\\*a\\* \\_b\\_ \\`c\\` \\~d\\~ \\[e\\] &lt;f&gt; &amp; \\\\ \\$",
      );
    });

    test("Escape the URL in the plain text", () => {
      const blocks = [
        richText({
          type: "rich_text_preformatted",
          elements: [
            text("curl http://localhost:3000/a_b https://example.com/"),
          ],
        }),
        richText({
          type: "rich_text_preformatted",
          elements: [text("www.example.com/a_b www.example.com/")],
        }),
      ];
      expect(blocksToMarkdown(blocks, context)).toBe(
        "<pre>curl http\\://localhost:3000/a\\_b https://example.com/</pre><pre>www\\.example.com/a\\_b www.example.com/</pre>",
      );
    });

    test("Do not link the unsafe URL", () => {
      const link = (url: string, text?: string) => {
        return text === undefined
          ? { type: "link", url }
          : { type: "link", url, text };
      };

      // The URL without a scheme is the HTML tag in `<>`
      expect(
        blocksToMarkdown(
          [
            richText(
              section(link("script"), text("alert(1)"), link("/script")),
            ),
          ],
          context,
        ),
      ).toBe("scriptalert(1)/script");

      expect(
        blocksToMarkdown(
          [
            richText(
              section(
                link("javascript:alert(1)", "Click"),
                link("javascript:alert(1)"),
                link("https://example.com/"),
              ),
            ),
          ],
          context,
        ),
      ).toBe("Clickjavascript:alert(1)<https://example.com/>");
    });

    test("Escape the characters of the Emoji", () => {
      const emoji = (name: string, unicode: string) => {
        return { type: "emoji", name, unicode };
      };

      // The code points are not limited to the Emoji
      expect(
        blocksToMarkdown(
          [
            richText(
              section(
                emoji("x", "3c-73-3e"),
                emoji("+1", "1f44d"),
                emoji("keycap_star", "2a-fe0f-20e3"),
              ),
            ),
          ],
          context,
        ),
      ).toBe("&lt;s&gt;👍\\*\ufe0f\u20e3");
    });

    test("Escape the URL containing the characters of HTML", () => {
      const pre = (...lines: string[]) => {
        return richText({
          type: "rich_text_preformatted",
          elements: [text(lines.join("\n"))],
        });
      };

      // The character references in the URL are displayed as they are, so it is not linked
      expect(
        blocksToMarkdown(
          [
            pre(
              "curl https://example.com/?a=1&b=2",
              "https://example.com/<id>",
              "www.example.com/?a=1&b=2",
              "https://example.com/a>\u3000b",
              "https://example.com/(a>)",
            ),
          ],
          context,
        ),
      ).toBe(
        "<pre>curl https\\://example.com/?a=1&amp;b=2<br>https\\://example.com/&lt;id&gt;<br>www\\.example.com/?a=1&amp;b=2<br>https\\://example.com/a&gt;\u3000b<br>https\\://example.com/(a&gt;)</pre>",
      );

      // The character references at the end of the URL are excluded from the link, so it is linked
      expect(
        blocksToMarkdown(
          [
            pre(
              "<https://example.com/> https://example.com/a>>.",
              'https://example.com/b>">',
              "https://example.com/c&",
            ),
          ],
          context,
        ),
      ).toBe(
        '<pre>&lt;https://example.com/&gt; https://example.com/a&gt;&gt;.<br>https://example.com/b&gt;"&gt;<br>https://example.com/c&amp;</pre>',
      );
    });

    test("Escape the URL followed by the non-ASCII whitespace", () => {
      const blocks = [
        richText({
          type: "rich_text_preformatted",
          elements: [
            text("http://localhost/a\u3000b_c http://localhost/d\u00a0e_f"),
          ],
        }),
        richText({
          type: "rich_text_preformatted",
          elements: [text("http://localhost/a b_c\nhttp://localhost/d\te_f")],
        }),
      ];
      expect(blocksToMarkdown(blocks, context)).toBe(
        "<pre>http\\://localhost/a\u3000b\\_c http\\://localhost/d\u00a0e\\_f</pre><pre>http://localhost/a b\\_c<br>http://localhost/d\te\\_f</pre>",
      );
    });

    test("Escape the URL split into the elements", () => {
      const blocks = [
        richText({
          type: "rich_text_preformatted",
          elements: [text("curl http://localhost:3000/api/get"), text("_user")],
        }),
        richText(
          section(
            text("http://localhost/a", { bold: true }),
            text("_b", { bold: true }),
            text("_c"),
          ),
        ),
      ];
      expect(blocksToMarkdown(blocks, context)).toBe(
        "<pre>curl http\\://localhost:3000/api/get\\_user</pre><strong>http\\://localhost/a\\_b</strong>\\_c",
      );
    });

    test("Style", () => {
      const blocks = [
        richText(
          section(
            text("b", { bold: true }),
            text("i", { italic: true }),
            text("s", { strike: true }),
            text("a | b", { code: true }),
            text("all", { bold: true, italic: true, strike: true, code: true }),
          ),
        ),
      ];
      expect(blocksToMarkdown(blocks, context)).toBe(
        "<strong>b</strong><em>i</em><del>s</del><code>a | b</code><del><em><strong><code>all</code></strong></em></del>",
      );
    });

    test("Link", () => {
      const blocks = [
        richText(
          section(
            { type: "link", url: "https://example.com/a", text: "Label [1]" },
            text(" "),
            { type: "link", url: "https://example.com/b" },
            text(" "),
            {
              type: "link",
              url: "https://example.com/c",
              text: "bold",
              style: { bold: true },
            },
            text(" "),
            {
              type: "message_mention",
              url: "https://example.slack.com/archives/C1/p1",
              text: "Message",
            },
          ),
        ),
      ];
      expect(blocksToMarkdown(blocks, context)).toBe(
        "[Label \\[1\\]](https://example.com/a) <https://example.com/b> <strong>[bold](https://example.com/c)</strong> [Message](https://example.slack.com/archives/C1/p1)",
      );
    });

    test("Mention", () => {
      const blocks = [
        richText(
          section(
            { type: "user", user_id: "U1" },
            { type: "user", user_id: "U2" },
            { type: "channel", channel_id: "C1" },
            { type: "channel", channel_id: "C2" },
            { type: "broadcast", range: "here" },
            { type: "usergroup", usergroup_id: "S1" },
          ),
        ),
      ];
      expect(blocksToMarkdown(blocks, context)).toBe(
        "<code>@alice</code><code>@U2</code><code>#general</code><code>#C2</code><code>@here</code><code>@S1</code>",
      );
    });

    test("Emoji", () => {
      const blocks = [
        richText(
          section(
            { type: "emoji", name: "+1", unicode: "1f44d-1f3fc" },
            { type: "emoji", name: "flag-gb" },
            { type: "emoji", name: "custom_emoji" },
          ),
        ),
      ];
      expect(blocksToMarkdown(blocks, context)).toBe("👍🏼🇬🇧:custom\\_emoji:");
    });

    test("List", () => {
      const list = (style: string, indent: number, ...items: string[]) => {
        return {
          type: "rich_text_list",
          style,
          indent,
          elements: items.map((item) => section(text(item))),
        };
      };
      const blocks = [
        richText(
          section(text("Before\n")),
          list("bullet", 0, "A", "B"),
          list("ordered", 1, "B-1", "B-2"),
          list("bullet", 2, "B-2-a"),
          list("bullet", 0, "C"),
          section(text("After")),
        ),
      ];
      expect(blocksToMarkdown(blocks, context)).toBe(
        "Before<ul><li>A</li><li>B<ol><li>B-1</li><li>B-2<ul><li>B-2-a</li></ul></li></ol></li><li>C</li></ul>After",
      );
    });

    test("Ordered list with the offset", () => {
      const blocks = [
        richText({
          type: "rich_text_list",
          style: "ordered",
          indent: 0,
          offset: 2,
          elements: [section(text("Third")), section(text("Fourth"))],
        }),
      ];
      expect(blocksToMarkdown(blocks, context)).toBe(
        '<ol start="3"><li>Third</li><li>Fourth</li></ol>',
      );
    });

    test("Quote and preformatted", () => {
      const blocks = [
        richText(
          section(text("Quote:\n")),
          { type: "rich_text_quote", elements: [text("A\nB")] },
          {
            type: "rich_text_preformatted",
            elements: [text("if (a < b) {\n  return `x`;\n}")],
          },
          section(text("End")),
        ),
      ];
      expect(blocksToMarkdown(blocks, context)).toBe(
        "Quote:<blockquote>A<br>B</blockquote><pre>if (a &lt; b) {<br>  return \\`x\\`;<br>}</pre>End",
      );
    });
  });

  test("Ordered list resumed after the nested list", () => {
    const list = (indent: number, offset: number, ...items: string[]) => {
      return {
        type: "rich_text_list",
        style: "ordered",
        indent,
        offset,
        elements: items.map((item) => section(text(item))),
      };
    };
    const blocks = [
      richText(
        list(0, 0, "1"),
        list(1, 0, "1-1"),
        list(0, 1, "2", "3"),
        list(1, 0, "3-1"),
        list(0, 4, "5"),
      ),
    ];
    expect(blocksToMarkdown(blocks, context)).toBe(
      '<ol><li>1<ol><li>1-1</li></ol></li><li>2</li><li>3<ol><li>3-1</li></ol></li><li value="5">5</li></ol>',
    );
  });

  test("Blocks of the application", () => {
    const blocks: Block[] = [
      { type: "header", text: { type: "plain_text", text: "Title :+1: <1>" } },
      {
        type: "section",
        text: { type: "mrkdwn", text: "*Bold* <@U1>" },
        fields: [{ type: "mrkdwn", text: "<https://example.com/|Field>" }],
      },
      { type: "divider" },
      {
        type: "context",
        elements: [
          { type: "image", image_url: "https://example.com/icon.png" },
          { type: "mrkdwn", text: "Context" },
          { type: "plain_text", text: "*plain*" },
        ],
      },
      {
        type: "image",
        image_url: "https://example.com/image.png",
        alt_text: "Alt",
      },
      {
        type: "actions",
        elements: [
          {
            type: "button",
            text: { type: "plain_text", text: "Open" },
            url: "https://example.com/open",
          },
          { type: "button", text: { type: "plain_text", text: "Approve" } },
        ],
      },
    ];
    expect(blocksToMarkdown(blocks, context)).toBe(
      "<strong>Title 👍 &lt;1&gt;</strong><br><strong>Bold</strong> <code>@alice</code><br>[Field](https://example.com/)<hr>Context \\*plain\\*<br>[Alt](https://example.com/image.png)<br>[Open](https://example.com/open)",
    );
  });

  test("Unsupported blocks", () => {
    const blocks: Block[] = [
      { type: "unknown_block" },
      { type: "rich_text" },
      { type: "section" },
    ];
    expect(blocksToMarkdown(blocks, context)).toBe("");
  });
});
