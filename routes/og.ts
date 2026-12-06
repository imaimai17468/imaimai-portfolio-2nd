import { defineHandler } from "void";
import { renderCard } from "../src/lib/og-image/render-card";
import { SITE_METADATA } from "../src/lib/site-metadata/site-metadata";

// Where a share card points when the card cannot be drawn, such as after
// Browser Run's daily allowance runs out.
const FALLBACK_IMAGE = "/og.png";

export const GET = defineHandler(async (c) => {
  const origin = new URL(c.req.url).origin;
  try {
    const png = await renderCard(SITE_METADATA, origin);
    return new Response(png, {
      headers: {
        "Cache-Control": "public, max-age=86400",
        "Content-Type": "image/png",
      },
    });
  } catch (error) {
    console.error("/og: the share card could not be drawn", error);
    // The cache keeps only a 200, and x-revalidate: 0 says so outright, so the
    // next request tries to draw again.
    return new Response(null, {
      headers: { Location: FALLBACK_IMAGE, "x-revalidate": "0" },
      status: 302,
    });
  }
});
