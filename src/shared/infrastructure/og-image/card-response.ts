import type { OgCardContent } from "./og-card";
import { type ReadAsset, renderCard } from "./render-card";

// Where a share card points when the card cannot be drawn, such as after
// Browser Run's daily allowance runs out.
const FALLBACK_IMAGE = "/og.png";

/**
 * Answers a request for a share card: the PNG of `content` drawn with the
 * files served from `origin` and read with `readAsset`, or a redirect to
 * `og.png` where drawing fails.
 * The cache keeps only a 200, and `x-revalidate: 0` says so outright, so the
 * next request after a failure tries to draw again.
 */
export async function respondWithCard(
  content: OgCardContent,
  origin: string,
  readAsset: ReadAsset
): Promise<Response> {
  try {
    const png = await renderCard(content, origin, readAsset);
    return new Response(png, {
      headers: {
        "Cache-Control": "public, max-age=86400",
        "Content-Type": "image/png",
      },
    });
  } catch (error) {
    console.error("/og: the share card could not be drawn", error);
    return new Response(null, {
      headers: { Location: FALLBACK_IMAGE, "x-revalidate": "0" },
      status: 302,
    });
  }
}
