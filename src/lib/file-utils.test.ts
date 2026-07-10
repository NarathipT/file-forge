import { describe, expect, it } from "vitest";
import { calculateResizeDimensions, formatBytes, makeOutputName } from "./file-utils";

describe("file utilities", () => {
  it("keeps aspect ratio when width changes", () => {
    expect(calculateResizeDimensions({ width: 4000, height: 3000 }, { mode: "dimensions", width: 2000, lockAspectRatio: true })).toEqual({ width: 2000, height: 1500 });
  });

  it("resizes by percent", () => {
    expect(calculateResizeDimensions({ width: 1200, height: 800 }, { mode: "percent", percent: 25, lockAspectRatio: true })).toEqual({ width: 300, height: 200 });
  });

  it("formats bytes using binary units", () => {
    expect(formatBytes(1536)).toBe("1.5 KB");
  });

  it("replaces the output extension", () => {
    expect(makeOutputName("holiday.photo.png", "webp")).toBe("holiday.photo.webp");
  });
});
