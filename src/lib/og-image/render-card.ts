import { renderOgImage } from "void/image";
import { loadCardFonts } from "./card-fonts";
import { ogCard, type OgCardContent } from "./og-card";

const readFile = async (url: string): Promise<Uint8Array> =>
  new Uint8Array(await (await fetch(url)).arrayBuffer());

/**
 * Renders the 1200 × 630 share card for `content` as PNG bytes, with the
 * avatar and the LINE Seed JP files it needs served from `origin`. Throws
 * where the renderer fails, such as Browser Run's daily allowance running out.
 */
export async function renderCard(
  content: OgCardContent,
  origin: string
): Promise<Uint8Array<ArrayBuffer>> {
  const { fonts, stack } = await loadCardFonts(
    `${content.title}${content.description}`,
    [700, 800],
    origin,
    readFile
  );
  return renderOgImage(ogCard(content, origin), {
    font: [...stack, "sans-serif"],
    fonts,
    lang: "ja",
  });
}
