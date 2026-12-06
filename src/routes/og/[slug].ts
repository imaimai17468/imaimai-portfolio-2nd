import { defineHandler } from "void";
import { findPostCard } from "@/features/blog/post-head";
import { POSTS } from "@/features/blog/posts";
import { respondWithCard } from "@/shared/infrastructure/og-image/card-response";
import { assetReader } from "@/shared/infrastructure/og-image/render-card";

export const GET = defineHandler((c) => {
  const card = findPostCard(POSTS, c.req.param("slug") ?? "");
  if (card === undefined) {
    return c.notFound();
  }
  return respondWithCard(
    card,
    new URL(c.req.url).origin,
    assetReader(c.env.ASSETS)
  );
});
