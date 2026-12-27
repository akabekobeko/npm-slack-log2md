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
|18:09|![](https://example.com/test/72.png)|test|Files.<br>https://example.com/files/sample.jpg<br>https://example.com/files/sample.md|
|18:09|![](https://example.com/test/72.png)|test|Sample.<br>Pre-text<blockquote>[sample/example] Text</blockquote><br><blockquote><code>@here</code> Text</blockquote>|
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
|<span id="1570212554.017000">18:09</span>|![](https://example.com/test/72.png)|test|Files.<br>https://example.com/files/sample.jpg<br>https://example.com/files/sample.md|
|<span id="1570212554.014000">18:09</span>|![](https://example.com/test/72.png)|test|Sample.<br>Pre-text<blockquote>[sample/example] Text</blockquote><br><blockquote><code>@here</code> Text</blockquote>|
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
});
