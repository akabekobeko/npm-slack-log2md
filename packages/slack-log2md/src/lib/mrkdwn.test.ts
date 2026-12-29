import { describe, expect, test } from "vitest";
import parseChannel from "./channel.js";
import type { Context } from "./inline.js";
import mrkdwnToMarkdown from "./mrkdwn.js";
import parseUser from "./user.js";

const context: Context = {
  channels: new Map([
    ["C1", parseChannel({ id: "C1", name: "general", purpose: {}, topic: {} })],
  ]),
  users: new Map([
    ["U1", parseUser({ id: "U1", profile: { display_name: "alice" } })],
  ]),
};

describe("mrkdwnToMarkdown", () => {
  test("Unsafe link", () => {
    // The URL that runs a script is not linked
    expect(
      mrkdwnToMarkdown(
        "<javascript:alert(1)|Click> <JavaScript:alert(1)> <data:text/html,x|Data> <file://server/share|Share>",
        context,
      ),
    ).toBe("Click JavaScript:alert(1) Data [Share](file://server/share)");

    // The link and the image of Markdown are not those of Slack, so they are displayed as they are
    expect(
      mrkdwnToMarkdown(
        "[x](javascript:alert(1)) ![](https://example.com/a.png) a\\b",
        context,
      ),
    ).toBe(
      "\\[x\\](javascript:alert(1)) !\\[\\](https://example.com/a.png) a\\\\b",
    );
    expect(
      mrkdwnToMarkdown(
        "<!date^1|[x](https://example.com/)> <[y](https://example.com/)>",
        context,
      ),
    ).toBe(
      "\\[x\\](https://example.com/) &lt;\\[y\\](https://example.com/)&gt;",
    );

    // The style is applied even if it is enclosed in the escaped characters
    expect(mrkdwnToMarkdown("[*bold*] *bold*\\", context)).toBe(
      "\\[<strong>bold</strong>\\] <strong>bold</strong>\\\\",
    );
  });

  test("Name of the mention in the code", () => {
    // The names are not escaped by Slack, unlike the text
    const unsafe: Context = {
      channels: new Map([
        [
          "C1",
          parseChannel({ id: "C1", name: "<b>&x", purpose: {}, topic: {} }),
        ],
      ]),
      users: new Map([
        [
          "U1",
          parseUser({
            id: "U1",
            profile: { display_name: "<img src=x onerror=alert(1)>" },
          }),
        ],
      ]),
    };
    expect(
      mrkdwnToMarkdown("`<@U1> <#C1> <@U2|a&amp;b>` ```<@U1>``` <@U1>", unsafe),
    ).toBe(
      "<code>@&lt;img src=x onerror=alert(1)&gt; #&lt;b&gt;&amp;x @a&amp;b</code> <pre>@&lt;img src=x onerror=alert(1)&gt;</pre> <code>@&lt;img src=x onerror=alert(1)&gt;</code>",
    );
  });

  test("URL in the plain text", () => {
    // The escaped URL is not linked automatically, the link of Slack is not changed
    expect(
      mrkdwnToMarkdown(
        "https://example.com/[a] https://example.com/?a=1&amp;b=2 https://example.com/ <https://example.com/[b]> <!date^1|https://example.com/[c]>",
        context,
      ),
    ).toBe(
      "https\\://example.com/\\[a\\] https\\://example.com/?a=1&amp;b=2 https://example.com/ <https://example.com/[b]> https\\://example.com/\\[c\\]",
    );
  });

  test("Unclosed HTML tag", () => {
    // `<` other than the markup of Slack is not the start of the HTML tag
    expect(
      mrkdwnToMarkdown("<img src=x onerror=alert(1)\n> a < b", context),
    ).toBe("&lt;img src=x onerror=alert(1)<br>> a &lt; b");
    expect(mrkdwnToMarkdown("`[x](y) <a` ```<b [z]```", context)).toBe(
      "<code>\\[x\\](y) &lt;a</code> <pre>&lt;b \\[z\\]</pre>",
    );
  });

  test("User", () => {
    expect(mrkdwnToMarkdown("<@U1> <@U1|bob>", context)).toBe(
      "<code>@alice</code> <code>@alice</code>",
    );
    expect(mrkdwnToMarkdown("<@U2> <@U2|bob>", context)).toBe(
      "<code>@U2</code> <code>@bob</code>",
    );

    // Consecutive mentions are not combined
    expect(mrkdwnToMarkdown("<@U1><@U2>", context)).toBe(
      "<code>@alice</code><code>@U2</code>",
    );
  });

  test("Channel", () => {
    expect(mrkdwnToMarkdown("<#C1> <#C1|> <#C1|old-name>", context)).toBe(
      "<code>#general</code> <code>#general</code> <code>#general</code>",
    );
    expect(mrkdwnToMarkdown("<#C2> <#C2|random>", context)).toBe(
      "<code>#C2</code> <code>#random</code>",
    );
  });

  test("Special mention", () => {
    expect(
      mrkdwnToMarkdown("<!here> <!channel> <!everyone> <!here|here>", context),
    ).toBe(
      "<code>@here</code> <code>@channel</code> <code>@everyone</code> <code>@here</code>",
    );
    expect(mrkdwnToMarkdown("<!subteam^S1|@devs> <!subteam^S1>", context)).toBe(
      "<code>@devs</code> <code>@S1</code>",
    );
    expect(
      mrkdwnToMarkdown("<!date^1796461200^{date}|Dec 5, 2026>", context),
    ).toBe("Dec 5, 2026");
  });

  test("Link", () => {
    expect(mrkdwnToMarkdown("<https://example.com/>", context)).toBe(
      "<https://example.com/>",
    );
    expect(mrkdwnToMarkdown("<https://example.com/a|Label>", context)).toBe(
      "[Label](https://example.com/a)",
    );
    expect(mrkdwnToMarkdown("<mailto:a@example.com|Mail>", context)).toBe(
      "[Mail](mailto:a@example.com)",
    );

    // Characters that break the Markdown link are escaped
    expect(
      mrkdwnToMarkdown("<https://example.com/a b(1)|Label [1]>", context),
    ).toBe("[Label \\[1\\]](https://example.com/a%20b%281%29)");
    expect(mrkdwnToMarkdown("<https://example.com/|C:\\>", context)).toBe(
      "[C:\\\\](https://example.com/)",
    );
  });

  test("Not the markup of Slack", () => {
    expect(mrkdwnToMarkdown("<!doctype html> <tag>", context)).toBe(
      "&lt;!doctype html&gt; &lt;tag&gt;",
    );
  });

  test("Style", () => {
    expect(mrkdwnToMarkdown("*bold* ~strike~ _italic_", context)).toBe(
      "<strong>bold</strong> <del>strike</del> _italic_",
    );
    expect(mrkdwnToMarkdown("「*太字*」 (*bold*).", context)).toBe(
      "「<strong>太字</strong>」 (<strong>bold</strong>).",
    );
    expect(mrkdwnToMarkdown("*<https://example.com/|Label>*", context)).toBe(
      "<strong>[Label](https://example.com/)</strong>",
    );

    // Not the style
    expect(mrkdwnToMarkdown("2*3*4 a * b * c", context)).toBe(
      "2*3*4 a * b * c",
    );
  });

  test("Inline code", () => {
    expect(mrkdwnToMarkdown("`a | b` `x``y`", context)).toBe(
      "<code>a | b</code> <code>x</code><code>y</code>",
    );

    // The content is displayed as it is
    expect(
      mrkdwnToMarkdown(
        "`*x* a_b :+1: &lt;tag&gt; <https://example.com/|Label> <https://example.com/> <@U1> <!here>` :+1:",
        context,
      ),
    ).toBe(
      "<code>\\*x\\* a\\_b :+1: &lt;tag&gt; Label https://example.com/ @alice @here</code> 👍",
    );

    // The escaped URL is not linked automatically
    expect(
      mrkdwnToMarkdown(
        "`curl <https://example.com/a_b>` `<http://www.example.com/a_b|www.example.com/a_b>`",
        context,
      ),
    ).toBe(
      "<code>curl https\\://example.com/a\\_b</code> <code>www\\.example.com/a\\_b</code>",
    );

    // The URL containing the character references is not linked automatically
    expect(
      mrkdwnToMarkdown(
        "`curl <https://example.com/?a=1&amp;b=2>` `&lt;https://example.com/&gt;` `https://example.com/a&#39;`",
        context,
      ),
    ).toBe(
      "<code>curl https\\://example.com/?a=1&amp;b=2</code> <code>&lt;https://example.com/&gt;</code> <code>https\\://example.com/a&#39;</code>",
    );

    // The quote and the style span the inline code
    expect(mrkdwnToMarkdown("&gt; A `b` C\n*D `e` F*", context)).toBe(
      "<blockquote>A <code>b</code> C</blockquote><strong>D <code>e</code> F</strong>",
    );
  });

  test("Emoji", () => {
    expect(mrkdwnToMarkdown(":flag-gb: :+1: :unknown-emoji:", context)).toBe(
      "🇬🇧 👍 :unknown-emoji:",
    );
    expect(mrkdwnToMarkdown(":+1::skin-tone-3:", context)).toBe("👍🏼");

    // Time is not Emoji, e.g. `:100:` is 💯
    expect(mrkdwnToMarkdown("12:100:30", context)).toBe("12:100:30");
  });

  test("Blockquote", () => {
    expect(mrkdwnToMarkdown("Quote:\n&gt; A\n&gt;B\nEnd", context)).toBe(
      "Quote:<br><blockquote>A<br>B</blockquote>End",
    );
  });

  test("Code block", () => {
    expect(mrkdwnToMarkdown("A\n```\nx = 1;\ny = 2;\n```\nB", context)).toBe(
      "A<br><pre>x = 1;<br>y = 2;</pre><br>B",
    );

    // Without line breaks
    expect(mrkdwnToMarkdown("```x = 1;``` *y*", context)).toBe(
      "<pre>x = 1;</pre> <strong>y</strong>",
    );

    // The content is displayed as it is
    expect(
      mrkdwnToMarkdown(
        "```*x* a_b :+1: `c` &lt;tag&gt; <https://example.com/|Label> <@U1>```",
        context,
      ),
    ).toBe("<pre>\\*x\\* a\\_b :+1: \\`c\\` &lt;tag&gt; Label @alice</pre>");

    // Not closed
    expect(mrkdwnToMarkdown("```x", context)).toBe("\\`\\`\\`x");
  });
});
