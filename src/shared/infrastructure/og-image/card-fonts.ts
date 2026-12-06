import { fontFileName, pickFontSubsets, type FontWeight } from "./font-subsets";

// The same files the site's stylesheet loads, so the build serves each one at
// one hashed path.
const FONT_FILE_URLS: Readonly<Record<string, string>> = import.meta.glob(
  "/node_modules/@fontsource/line-seed-jp/files/*-{700,800}-normal.woff2",
  { eager: true, import: "default", query: "?url" }
);

const fileUrlOf = (fileName: string): string | undefined =>
  Object.entries(FONT_FILE_URLS).find(([path]) =>
    path.endsWith(`/${fileName}`)
  )?.[1];

/** A font face as `void/image` takes it: the file's bytes, a name and a weight. */
export interface CardFont {
  readonly data: Uint8Array;
  readonly name: string;
  readonly weight: FontWeight;
}

/** The faces of the subset `key` the card draws: one family per subset, so each character falls back to the file that has it. */
export function cardFontName(key: string): string {
  return `LINE Seed JP ${key}`;
}

/**
 * The faces that draw `text` at `weights`, read from `origin` with
 * `fetchFile`. Every subset's family name goes into the returned `stack`
 * once, in the order the renderer should try them.
 *
 * The faces go to the renderer as bytes. Handed URLs, Browser Run fetched
 * each file itself and took its screenshot before a title in many subsets
 * had all its files, so the title came out blank.
 */
export async function loadCardFonts(
  text: string,
  weights: readonly FontWeight[],
  origin: string,
  fetchFile: (url: string) => Promise<Uint8Array>
): Promise<{ fonts: CardFont[]; stack: string[] }> {
  const subsets = pickFontSubsets(text);
  const faces = subsets.flatMap((subset) =>
    weights.flatMap((weight) => {
      const path = fileUrlOf(fontFileName(subset.key, weight));
      return path === undefined
        ? []
        : [{ name: cardFontName(subset.key), path, weight }];
    })
  );
  const fonts = await Promise.all(
    faces.map(async ({ name, path, weight }): Promise<CardFont> => ({
      data: await fetchFile(new URL(path, origin).href),
      name,
      weight,
    }))
  );
  return { fonts, stack: subsets.map((subset) => cardFontName(subset.key)) };
}
