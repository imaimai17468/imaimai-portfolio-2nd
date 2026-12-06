import { describe, expect, it } from "vite-plus/test";
import {
  fontFileName,
  parseUnicodeRange,
  pickFontSubsets,
} from "./font-subsets";

describe(parseUnicodeRange, () => {
  it("should read single code points and ranges as inclusive pairs", () => {
    expect(parseUnicodeRange("U+25ee8,U+0-ff, U+26ff6-26ff8")).toStrictEqual([
      [0x25ee8, 0x25ee8],
      [0x0, 0xff],
      [0x26ff6, 0x26ff8],
    ]);
  });
});

describe(pickFontSubsets, () => {
  it("should leave out the files that hold no character of the text", () => {
    const keys = pickFontSubsets("imaimai17468").map((subset) => subset.key);

    expect([
      keys.includes("latin"),
      keys.includes("cyrillic"),
      keys.length < 5,
    ]).toStrictEqual([true, false, true]);
  });

  it("should add the files holding the kana when the text has Japanese", () => {
    const keys = pickFontSubsets("imaimai17468のポートフォリオサイト").map(
      (subset) => subset.key
    );

    expect([keys.includes("latin"), keys.length > 1]).toStrictEqual([
      true,
      true,
    ]);
  });

  it("should pick nothing for empty text", () => {
    expect(pickFontSubsets("")).toStrictEqual([]);
  });
});

describe(fontFileName, () => {
  it.each([
    ["[12]", 800, "line-seed-jp-12-800-normal.woff2"],
    ["latin", 700, "line-seed-jp-latin-700-normal.woff2"],
  ] as const)("should name subset %s at %i as %s", (key, weight, expected) => {
    expect(fontFileName(key, weight)).toBe(expected);
  });
});
