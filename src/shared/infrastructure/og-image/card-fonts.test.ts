import { describe, expect, it } from "vite-plus/test";
import { loadCardFonts } from "./card-fonts";

describe(loadCardFonts, () => {
  it("should give one face per subset and weight, and list each subset once in the stack", async () => {
    const { fonts, stack } = await loadCardFonts(
      "abc",
      [700, 800],
      "https://imaim.ai",
      () => Promise.resolve(new Uint8Array([1]))
    );

    expect({
      faces: fonts.map((font) => `${font.name} ${font.weight}`),
      stackIsUnique: new Set(stack).size === stack.length,
    }).toStrictEqual({
      faces: stack.flatMap((name) => [`${name} 700`, `${name} 800`]),
      stackIsUnique: true,
    });
  });

  it("should read each face's bytes from the site's own origin", async () => {
    const bytes = new Uint8Array([1, 2, 3]);
    const read: string[] = [];

    const { fonts } = await loadCardFonts(
      "abc",
      [800],
      "https://imaim.ai",
      (url) => {
        read.push(url);
        return Promise.resolve(bytes);
      }
    );

    expect(fonts.every((font) => font.data === bytes)).toBe(true);
    expect(read.every((url) => url.startsWith("https://imaim.ai/"))).toBe(true);
  });
});
