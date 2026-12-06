import { defineHandler } from "void";
import { renderFeed } from "@/features/blog/feed";
import { BLOG_NAME, SITE_ORIGIN } from "@/features/blog/post-head";
import { POSTS } from "@/features/blog/posts";

export const GET = defineHandler(
  () =>
    new Response(
      renderFeed(POSTS, {
        description: BLOG_NAME,
        origin: SITE_ORIGIN,
        title: BLOG_NAME,
      }),
      { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } }
    )
);
