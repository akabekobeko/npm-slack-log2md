import { describe, expect, test } from "vitest";
import { parseArgv } from "./cli.js";

describe("CLI", () => {
  describe("input", () => {
    test("--input", () => {
      const argv = ["", "", "--input", "./"];
      const options = parseArgv(argv);
      expect(options.input).toBe("./");
      expect(options.output).toBeUndefined();
      expect(options.report).toBeFalsy();
    });

    test("-i", () => {
      const argv = ["", "", "-i", "./"];
      const options = parseArgv(argv);
      expect(options.input).toBe("./");
      expect(options.output).toBeUndefined();
      expect(options.report).toBeFalsy();
    });
  });

  describe("output", () => {
    test("--output", () => {
      const argv = ["", "", "--output", "./"];
      const options = parseArgv(argv);
      expect(options.input).toBeUndefined();
      expect(options.output).toBe("./");
      expect(options.report).toBeFalsy();
    });

    test("-o", () => {
      const argv = ["", "", "-o", "./"];
      const options = parseArgv(argv);
      expect(options.input).toBeUndefined();
      expect(options.output).toBe("./");
      expect(options.report).toBeFalsy();
    });
  });

  describe("report", () => {
    test("--report", () => {
      const argv = ["", "", "--report"];
      const options = parseArgv(argv);
      expect(options.input).toBeUndefined();
      expect(options.output).toBeUndefined();
      expect(options.report).toBeTruthy();
    });

    test("-r", () => {
      const argv = ["", "", "-r"];
      const options = parseArgv(argv);
      expect(options.input).toBeUndefined();
      expect(options.output).toBeUndefined();
      expect(options.report).toBeTruthy();
    });
  });

  describe("flags", () => {
    test("Default", () => {
      const options = parseArgv(["", "", "-i", "./"]);
      expect(options.groupingSameDayByUTC).toBe(false);
      expect(options.githubWiki).toBe(false);
      expect(options.addUniqueMessageId).toBe(false);
      expect(options.ignore.channelLogin).toBe(false);
      expect(options.version).toBe(false);
      expect(options.help).toBe(false);
    });

    test("All", () => {
      const options = parseArgv([
        "",
        "",
        "--grouping-same-day-by-utc",
        "--github-wiki",
        "--add-unique-message-id",
        "--ignore-channel-login",
      ]);
      expect(options.groupingSameDayByUTC).toBe(true);
      expect(options.githubWiki).toBe(true);
      expect(options.addUniqueMessageId).toBe(true);
      expect(options.ignore.channelLogin).toBe(true);
    });
  });

  describe("version", () => {
    test("--version", () => {
      expect(parseArgv(["", "", "--version"]).version).toBe(true);
    });

    test("-v", () => {
      expect(parseArgv(["", "", "-v"]).version).toBe(true);
    });
  });

  describe("help", () => {
    test("--help", () => {
      expect(parseArgv(["", "", "--help"]).help).toBe(true);
    });

    test("-h", () => {
      expect(parseArgv(["", "", "-h"]).help).toBe(true);
    });

    test("No arguments", () => {
      expect(parseArgv(["", ""]).help).toBe(true);
    });
  });

  describe("error", () => {
    test("Unknown option", () => {
      expect(() => parseArgv(["", "", "--unknown"])).toThrow();
    });

    test("Missing value", () => {
      expect(() => parseArgv(["", "", "--input"])).toThrow();
    });

    test("Positional argument", () => {
      expect(() => parseArgv(["", "", "./logs"])).toThrow();
    });
  });
});
