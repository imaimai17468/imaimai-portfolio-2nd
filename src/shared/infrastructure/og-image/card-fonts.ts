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

/** A font face as `void/image` takes it: bytes, or a URL the renderer fetches itself. */
export interface CardFont {
  readonly data: Uint8Array | { readonly url: string };
  readonly name: string;
  readonly weight: FontWeight;
}

/** Where a face's file comes from: a URL the renderer can fetch, or one this Worker reads first. */
export type FontSource =
  | { readonly kind: "url"; readonly url: string }
  | { readonly kind: "fetch"; readonly url: string };

/**
 * Decides how the renderer gets the file at `path` on `origin`. Browser Run
 * takes only an HTTPS URL, so a page served over plain http (the dev server)
 * reads the bytes and hands them over.
 */
export function pickFontSource(origin: string, path: string): FontSource {
  const url = new URL(path, origin).href;
  return origin.startsWith("https:")
    ? { kind: "url", url }
    : { kind: "fetch", url };
}

/** The faces of the subset `key` the card draws: one family per subset, so each character falls back to the file that has it. */
export function cardFontName(key: string): string {
  return `LINE Seed JP ${key}`;
}

/**
 * The faces that draw `text` at `weights`, served from `origin`. Every
 * subset's family name goes into the returned `stack` once, in the order the
 * renderer should try them.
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
    faces.map(async ({ name, path, weight }): Promise<CardFont> => {
      const source = pickFontSource(origin, path);
      const data =
        source.kind === "url"
          ? { url: source.url }
          : await fetchFile(source.url);
      return { data, name, weight };
    })
  );
  return { fonts, stack: subsets.map((subset) => cardFontName(subset.key)) };
}
