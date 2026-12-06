import { renderOgImage } from "void/image";
import { loadCardFonts } from "./card-fonts";
import { ogCard, type OgCardContent } from "./og-card";

/** Reads a file this site serves, by its URL. */
export type ReadAsset = (url: string) => Promise<Response>;

/**
 * The reader for the site's own files: the Worker's static assets binding
 * where it has the file, and a plain fetch otherwise. A Worker cannot fetch
 * its own custom domain, so in production the binding is the way in; the dev
 * server serves the font files from /node_modules/, which only a fetch finds.
 */
export function assetReader(
  assets: { fetch(request: Request): Promise<Response> } | undefined,
  fetchUrl: (url: string) => Promise<Response> = fetch
): ReadAsset {
  return async (url) => {
    const fromAssets = await assets?.fetch(new Request(url));
    return fromAssets?.ok ? fromAssets : fetchUrl(url);
  };
}

// A 404 page read as font or image bytes would draw a broken card that the
// cache keeps for a year, so a failed read throws and /og falls back.
const bytesOf =
  (readAsset: ReadAsset) =>
  async (url: string): Promise<Uint8Array> => {
    const response = await readAsset(url);
    if (!response.ok) {
      throw new Error(`${url} answered ${response.status}`);
    }
    return new Uint8Array(await response.arrayBuffer());
  };

/**
 * Renders the 1200 × 630 share card for `content` as PNG bytes, with the
 * avatar served from `origin` and the LINE Seed JP files it needs read with
 * `readAsset`. Throws where the renderer fails, such as Browser Run's daily
 * allowance running out.
 */
export async function renderCard(
  content: OgCardContent,
  origin: string,
  readAsset: ReadAsset
): Promise<Uint8Array<ArrayBuffer>> {
  const { fonts, stack } = await loadCardFonts(
    `${content.title}${content.description}`,
    [700, 800],
    origin,
    bytesOf(readAsset)
  );
  return renderOgImage(ogCard(content, origin), {
    font: [...stack, "sans-serif"],
    fonts,
    lang: "ja",
  });
}
