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
  test("User", () => {
    expect(mrkdwnToMarkdown("<@U1> <@U1|bob>", context)).toBe(
      "`@alice` `@alice`",
    );
    expect(mrkdwnToMarkdown("<@U2> <@U2|bob>", context)).toBe("`@U2` `@bob`");
  });

  test("Channel", () => {
    expect(mrkdwnToMarkdown("<#C1> <#C1|> <#C1|old-name>", context)).toBe(
      "`#general` `#general` `#general`",
    );
    expect(mrkdwnToMarkdown("<#C2> <#C2|random>", context)).toBe(
      "`#C2` `#random`",
    );
  });

  test("Special mention", () => {
    expect(
      mrkdwnToMarkdown("<!here> <!channel> <!everyone> <!here|here>", context),
    ).toBe("`@here` `@channel` `@everyone` `@here`");
    expect(mrkdwnToMarkdown("<!subteam^S1|@devs> <!subteam^S1>", context)).toBe(
      "`@devs` `@S1`",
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
    expect(mrkdwnToMarkdown("2*3*4 a * b * c `*code*`", context)).toBe(
      "2*3*4 a * b * c `*code*`",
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

    // Without line breaks, and the content is not styled
    expect(mrkdwnToMarkdown("```*x* :+1:``` *y*", context)).toBe(
      "<pre>*x* :+1:</pre> <strong>y</strong>",
    );

    // Not closed
    expect(mrkdwnToMarkdown("```x", context)).toBe("```x");
  });
});
