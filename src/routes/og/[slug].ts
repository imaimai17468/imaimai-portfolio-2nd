import { defineHandler } from "void";
import { findPostCard } from "@/features/blog/post-head";
import { POSTS } from "@/features/blog/posts";
import { respondWithCard } from "@/shared/infrastructure/og-image/card-response";

export const GET = defineHandler((c) => {
  const card = findPostCard(POSTS, c.req.param("slug") ?? "");
  if (card === undefined) {
    return c.notFound();
  }
  return respondWithCard(card, new URL(c.req.url).origin);
});
