import { defineHandler } from "void";
import { findPostCard } from "../../src/lib/blog/post-head";
import { POSTS } from "../../src/lib/blog/posts";
import { respondWithCard } from "../../src/lib/og-image/card-response";

export const GET = defineHandler((c) => {
  const card = findPostCard(POSTS, c.req.param("slug") ?? "");
  if (card === undefined) {
    return c.notFound();
  }
  return respondWithCard(card, new URL(c.req.url).origin);
});
