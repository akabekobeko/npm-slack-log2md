import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { readChannels, readMessages, readUsers } from "./log2md.js";
import messagesToMarkdown from "./markdown.js";
import parseMessage from "./message.js";

const fixturesDir = path.resolve(import.meta.dirname, "../../tests/fixtures");

describe("messagesToMarkdown", () => {
  test("Create markdown", async () => {
    const channels = await readChannels(fixturesDir);
    const users = await readUsers(fixturesDir);
    const messages = await readMessages(
      path.join(fixturesDir, "general/messages.json"),
    );
    const actual = messagesToMarkdown(messages, channels, users, {
      addUniqueMessageId: false,
    });
    const expected = `|Time (UTC)|Icon|Name|Message|
|---|---|---|---|
|13:43|![](https://example.com/test/72.png)|test|<code>@test</code> has joined the channel|
|07:02|![](https://example.com/test/72.png)|test|<code>@test</code> <code>#general</code> Sample message<br>Sample<br><br>Sample|
|07:02|![](https://example.com/bot/72.png)|Sample Bot|🇬🇧:  Sample message.|
|15:22|![](https://example.com/test/72.png)|test|Quote: <br><blockquote>Sample<br>Text</blockquote>Please read the above.|
|18:09|![](https://example.com/test/72.png)|test|Code: <br><pre>const value = 'code';<br>console.log(value);</pre><br>Please read the above.|
|18:09|![](https://example.com/test/72.png)|test|Files.<br><https://example.com/files/sample.jpg><br><https://example.com/files/sample.md>|
|18:09|![](https://example.com/test/72.png)|test|Sample.<br>Pre-text<blockquote>\\[sample/example\\] Text</blockquote><br><blockquote><code>@here</code> Text</blockquote>|
`;
    expect(actual).toBe(expected);
  });

  test("With an unique identifier of message", async () => {
    const channels = await readChannels(fixturesDir);
    const users = await readUsers(fixturesDir);
    const messages = await readMessages(
      path.join(fixturesDir, "general/messages.json"),
    );
    const actual = messagesToMarkdown(messages, channels, users, {
      addUniqueMessageId: true,
    });
    const expected = `|Time (UTC)|Icon|Name|Message|
|---|---|---|---|
|<span id="1569073381.002100">13:43</span>|![](https://example.com/test/72.png)|test|<code>@test</code> has joined the channel|
|<span id="1570172544.014600">07:02</span>|![](https://example.com/test/72.png)|test|<code>@test</code> <code>#general</code> Sample message<br>Sample<br><br>Sample|
|<span id="1570172545.014700">07:02</span>|![](https://example.com/bot/72.png)|Sample Bot|🇬🇧:  Sample message.|
|<span id="1570202544.012700">15:22</span>|![](https://example.com/test/72.png)|test|Quote: <br><blockquote>Sample<br>Text</blockquote>Please read the above.|
|<span id="1570212554.014000">18:09</span>|![](https://example.com/test/72.png)|test|Code: <br><pre>const value = 'code';<br>console.log(value);</pre><br>Please read the above.|
|<span id="1570212554.017000">18:09</span>|![](https://example.com/test/72.png)|test|Files.<br><https://example.com/files/sample.jpg><br><https://example.com/files/sample.md>|
|<span id="1570212554.014000">18:09</span>|![](https://example.com/test/72.png)|test|Sample.<br>Pre-text<blockquote>\\[sample/example\\] Text</blockquote><br><blockquote><code>@here</code> Text</blockquote>|
`;
    expect(actual).toBe(expected);
  });

  test("Latest log format", async () => {
    const channels = await readChannels(fixturesDir);
    const users = await readUsers(fixturesDir);
    const messages = await readMessages(
      path.join(fixturesDir, "general/2026-12-05.json"),
    );
    const actual = messagesToMarkdown(messages, channels, users, {
      addUniqueMessageId: false,
    });
    const expected = await readFile(
      path.resolve(fixturesDir, "../expected/2026-12-05.md"),
      "utf8",
    );
    expect(actual).toBe(expected);
  });

  test("Keep the columns of the table", () => {
    const message = parseMessage({
      type: "message",
      user: "U1",
      username: "a|b",
      ts: "1796461200.000100",
      text: "a | b <https://example.com/?q=a|b|Label>\r\nNext",
    });
    const actual = messagesToMarkdown([message], new Map(), new Map(), {
      addUniqueMessageId: false,
    });
    const row = actual.trimEnd().split("\n")[2];
    expect(row).toBe(
      "|09:00||a\\|b|a \\| b [b\\|Label](https://example.com/?q=a)<br>Next|",
    );

    // Delimiters of the cells are 5, others are escaped
    expect(row.match(/(?<!\\)\|/g)).toHaveLength(5);
  });

  describe("Untrusted values of the log", () => {
    /**
     * Convert the message to the row of the table.
     * @param obj Properties of the message.
     * @returns Row.
     */
    const toRow = (obj: any): string => {
      const message = parseMessage({
        type: "message",
        user: "U1",
        ts: "1796461200.000100",
        text: "A",
        ...obj,
      });
      const actual = messagesToMarkdown([message], new Map(), new Map(), {
        addUniqueMessageId: true,
      });
      return actual.trimEnd().split("\n")[2];
    };

    test("Escape the name of the user", () => {
      expect(
        toRow({
          username:
            "<img src=x onerror=alert(1)> [x](https://example.com/) a_b",
        }),
      ).toBe(
        '|<span id="1796461200.000100">09:00</span>||&lt;img src=x onerror=alert(1)&gt; \\[x\\](https://example.com/) a\\_b|A|',
      );
    });

    test("Remove the characters other than the identifier", () => {
      expect(
        toRow({ ts: '1796461200.000100"><script>alert(1)</script>' }),
      ).toContain('<span id="1796461200.000100scriptalert1script">');
    });

    test("Do not output the unsafe URL of the image", () => {
      expect(
        toRow({
          user_profile: {
            image_72: "https://example.com/a.png) <script>alert(1)</script>",
          },
        }),
      ).toBe(
        '|<span id="1796461200.000100">09:00</span>|![](https://example.com/a.png%29%20%3Cscript%3Ealert%281%29%3C/script%3E)||A|',
      );

      expect(toRow({ user_profile: { image_72: "javascript:alert(1)" } })).toBe(
        '|<span id="1796461200.000100">09:00</span>|||A|',
      );
    });

    test("Do not link the unsafe URL of the file", () => {
      expect(
        toRow({
          files: [
            { permalink: "<script>alert(1)</script>" },
            { permalink: "javascript:alert(1)", title: "File" },
            { permalink: "https://example.com/a_b" },
          ],
        }),
      ).toBe(
        '|<span id="1796461200.000100">09:00</span>|||A<br>&lt;script&gt;alert(1)&lt;/script&gt;<br>File<br><https://example.com/a_b>|',
      );
    });

    test("Escape the attachment", () => {
      expect(
        toRow({
          attachments: [
            {
              fallback:
                "<img src=x onerror=alert(1)> <https://example.com/|Label> [x](javascript:alert(1))",
            },
            { title: "Title", title_link: "javascript:alert(1)" },
          ],
        }),
      ).toBe(
        '|<span id="1796461200.000100">09:00</span>|||A<br><blockquote>&lt;img src=x onerror=alert(1)&gt; [Label](https://example.com/) \\[x\\](javascript:alert(1))</blockquote><br><blockquote>Title</blockquote>|',
      );
    });
  });
});
