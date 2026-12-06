import unicodeRanges from "@fontsource/line-seed-jp/unicode.json";

/** A weight the site's stylesheet loads, and so one the card may draw. */
export type FontWeight = 700 | 800;

/** One of the files `@fontsource/line-seed-jp` splits the family into, and the code points it draws. */
export interface FontSubset {
  readonly key: string;
  readonly ranges: readonly (readonly [number, number])[];
}

const parseRange = (token: string): readonly [number, number] => {
  const [start, end = start] = token.trim().replace(/^U\+/iu, "").split("-");
  return [Number.parseInt(start, 16), Number.parseInt(end, 16)];
};

/** Parses a CSS `unicode-range` value such as `U+0-ff,U+4e00-4e10` into inclusive pairs. */
export function parseUnicodeRange(
  value: string
): (readonly [number, number])[] {
  return value.split(",").map(parseRange);
}

/** Every file the family ships, keyed as `unicode.json` keys them (`[12]`, `latin`). */
export const FONT_SUBSETS: readonly FontSubset[] = Object.entries(
  unicodeRanges
).map(([key, value]) => ({ key, ranges: parseUnicodeRange(value) }));

const covers = (subset: FontSubset, codePoint: number): boolean =>
  subset.ranges.some(([start, end]) => codePoint >= start && codePoint <= end);

/**
 * Picks the subsets that draw at least one character of `text`, in the order
 * `FONT_SUBSETS` lists them, so a card loads only the files its words need.
 */
export function pickFontSubsets(text: string): FontSubset[] {
  // Code points rather than graphemes: a font file covers code points.
  const codePoints = new Set(
    Array.from(text, (character) => character.codePointAt(0) ?? 0)
  );
  return FONT_SUBSETS.filter((subset) =>
    [...codePoints].some((codePoint) => covers(subset, codePoint))
  );
}

/** The file name `@fontsource/line-seed-jp` gives a subset at `weight`. */
export function fontFileName(key: string, weight: FontWeight): string {
  return `line-seed-jp-${key.replace(/^\[(\d+)\]$/u, "$1")}-${weight}-normal.woff2`;
}
