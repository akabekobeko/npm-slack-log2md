import path from "node:path";
import { describe, expect, test } from "vitest";
import { readMessages, readUsers } from "./log2md.js";
import parseMessage from "./message.js";
import getMetadata from "./metadata.js";

const fixturesDir = path.resolve(import.meta.dirname, "../../tests/fixtures");

describe("getMetadata", () => {
  test("Metadata", async () => {
    const users = await readUsers(fixturesDir);
    const messages = await readMessages(
      path.join(fixturesDir, "general/messages.json"),
    );

    let data = getMetadata(messages[0], users);
    expect(data.time).toBe("13:43");
    expect(data.username).toBe("test");
    expect(data.imageURL).toBe("https://example.com/test/72.png");

    data = getMetadata(messages[1], users);
    expect(data.time).toBe("07:02");
    expect(data.username).toBe("test");
    expect(data.imageURL).toBe("https://example.com/test/72.png");

    data = getMetadata(messages[2], users);
    expect(data.time).toBe("07:02");
    expect(data.username).toBe("Sample Bot");
    expect(data.imageURL).toBe("https://example.com/bot/72.png");
  });

  test("Bot that is not included in the users", () => {
    const message = parseMessage({
      type: "message",
      user: "UNKNOWN",
      bot_id: "UNKNOWNBOT",
      ts: "1796461200.000100",
      text: "Text",
      bot_profile: {
        name: "Notifier",
        icons: { image_72: "https://example.com/notifier/72.png" },
      },
    });
    const data = getMetadata(message, new Map());
    expect(data.time).toBe("09:00");
    expect(data.username).toBe("Notifier");
    expect(data.imageURL).toBe("https://example.com/notifier/72.png");
  });
});
