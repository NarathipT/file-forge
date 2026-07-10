import { describe, expect, it } from "vitest";
import { normalizeRotation, parsePageRanges } from "./pdf-utils";

describe("pdf utilities", () => {
  it("parses comma separated page ranges into zero-based indexes", () => {
    expect(parsePageRanges("1, 3-5, 8", 10)).toEqual([0, 2, 3, 4, 7]);
  });

  it("rejects pages outside the document", () => {
    expect(() => parsePageRanges("2-7", 5)).toThrow("Page 7 is outside this PDF");
  });

  it("normalizes rotation into clockwise quarter turns", () => {
    expect(normalizeRotation(450)).toBe(90);
    expect(normalizeRotation(-90)).toBe(270);
  });
});
