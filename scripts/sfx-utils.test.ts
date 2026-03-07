import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { parseCliArgs, nextFileIndex, buildApiRequest } from "./sfx-utils.js";

describe("parseCliArgs", () => {
  it("returns parsed args when name and prompt are provided", () => {
    const result = parseCliArgs({ name: "kick", prompt: "punchy kick drum" });
    expect(result).toEqual({
      name: "kick",
      prompt: "punchy kick drum",
      loop: false,
    });
  });

  it("throws when name is missing", () => {
    expect(() => parseCliArgs({ prompt: "test" })).toThrow("--name is required");
  });

  it("throws when prompt is missing", () => {
    expect(() => parseCliArgs({ name: "kick" })).toThrow("--prompt is required");
  });

  it("parses duration as a number", () => {
    const result = parseCliArgs({ name: "x", prompt: "y", duration: "2.5" });
    expect(result.duration).toBe(2.5);
  });

  it("throws when duration is out of range", () => {
    expect(() =>
      parseCliArgs({ name: "x", prompt: "y", duration: "0.1" })
    ).toThrow("--duration must be between 0.5 and 30");

    expect(() =>
      parseCliArgs({ name: "x", prompt: "y", duration: "31" })
    ).toThrow("--duration must be between 0.5 and 30");
  });

  it("throws when duration is not a number", () => {
    expect(() =>
      parseCliArgs({ name: "x", prompt: "y", duration: "abc" })
    ).toThrow("--duration must be between 0.5 and 30");
  });

  it("parses influence as a number", () => {
    const result = parseCliArgs({ name: "x", prompt: "y", influence: "0.8" });
    expect(result.influence).toBe(0.8);
  });

  it("throws when influence is out of range", () => {
    expect(() =>
      parseCliArgs({ name: "x", prompt: "y", influence: "-0.1" })
    ).toThrow("--influence must be between 0.0 and 1.0");

    expect(() =>
      parseCliArgs({ name: "x", prompt: "y", influence: "1.5" })
    ).toThrow("--influence must be between 0.0 and 1.0");
  });

  it("passes through the loop flag", () => {
    const result = parseCliArgs({ name: "x", prompt: "y", loop: true });
    expect(result.loop).toBe(true);
  });
});

describe("nextFileIndex", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "sfx-test-"));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true });
  });

  it("returns 1 for an empty directory", async () => {
    expect(await nextFileIndex(dir)).toBe(1);
  });

  it("returns 2 when 001.mp3 exists", async () => {
    await writeFile(join(dir, "001.mp3"), "");
    expect(await nextFileIndex(dir)).toBe(2);
  });

  it("returns one past the highest index", async () => {
    await writeFile(join(dir, "001.mp3"), "");
    await writeFile(join(dir, "003.mp3"), "");
    expect(await nextFileIndex(dir)).toBe(4);
  });

  it("ignores non-matching files", async () => {
    await writeFile(join(dir, "001.mp3"), "");
    await writeFile(join(dir, "notes.txt"), "");
    await writeFile(join(dir, "foo.mp3"), "");
    expect(await nextFileIndex(dir)).toBe(2);
  });
});

describe("buildApiRequest", () => {
  it("builds a minimal request", () => {
    expect(
      buildApiRequest({ name: "x", prompt: "swoosh", loop: false })
    ).toEqual({ text: "swoosh" });
  });

  it("includes durationSeconds when set", () => {
    expect(
      buildApiRequest({ name: "x", prompt: "y", duration: 3, loop: false })
    ).toEqual({ text: "y", durationSeconds: 3 });
  });

  it("includes promptInfluence when set", () => {
    expect(
      buildApiRequest({ name: "x", prompt: "y", influence: 0.8, loop: false })
    ).toEqual({ text: "y", promptInfluence: 0.8 });
  });

  it("includes loop when true", () => {
    expect(
      buildApiRequest({ name: "x", prompt: "y", loop: true })
    ).toEqual({ text: "y", loop: true });
  });

  it("omits loop when false", () => {
    const req = buildApiRequest({ name: "x", prompt: "y", loop: false });
    expect(req).not.toHaveProperty("loop");
  });

  it("includes all optional fields together", () => {
    expect(
      buildApiRequest({
        name: "x",
        prompt: "y",
        duration: 5,
        influence: 0.7,
        loop: true,
      })
    ).toEqual({
      text: "y",
      durationSeconds: 5,
      promptInfluence: 0.7,
      loop: true,
    });
  });
});
