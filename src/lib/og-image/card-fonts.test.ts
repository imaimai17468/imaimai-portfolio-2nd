import { describe, expect, it } from "vite-plus/test";
import { loadCardFonts, pickFontSource } from "./card-fonts";

describe(pickFontSource, () => {
  it("should hand Browser Run the HTTPS URL when the site is served over HTTPS", () => {
    expect(pickFontSource("https://imaim.ai", "/assets/a.woff2")).toStrictEqual(
      {
        kind: "url",
        url: "https://imaim.ai/assets/a.woff2",
      }
    );
  });

  it("should read the file first when the site is served over plain http", () => {
    expect(
      pickFontSource("http://localhost:5173", "/assets/a.woff2")
    ).toStrictEqual({
      kind: "fetch",
      url: "http://localhost:5173/assets/a.woff2",
    });
  });
});

describe(loadCardFonts, () => {
  it("should give one face per subset and weight, and list each subset once in the stack", async () => {
    const { fonts, stack } = await loadCardFonts(
      "abc",
      [700, 800],
      "https://imaim.ai",
      () => Promise.reject(new Error("not read over HTTPS"))
    );

    expect({
      faces: fonts.map((font) => `${font.name} ${font.weight}`),
      stackIsUnique: new Set(stack).size === stack.length,
      urls: fonts.every(
        (font) =>
          "url" in font.data && font.data.url.startsWith("https://imaim.ai/")
      ),
    }).toStrictEqual({
      faces: stack.flatMap((name) => [`${name} 700`, `${name} 800`]),
      stackIsUnique: true,
      urls: true,
    });
  });

  it("should read the bytes of each face over plain http", async () => {
    const bytes = new Uint8Array([1, 2, 3]);

    const { fonts } = await loadCardFonts(
      "abc",
      [800],
      "http://localhost:5173",
      () => Promise.resolve(bytes)
    );

    expect(fonts.every((font) => font.data === bytes)).toBe(true);
  });
});
