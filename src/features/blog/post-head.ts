import type { HeadConfig } from "void";
import { SITE_METADATA } from "@/domain/site-metadata";
import type { OgCardContent } from "@/shared/infrastructure/og-image/og-card";
import type { Post } from "./posts";

/** The blog's name, which a post's share card shows under the post's title. */
export const BLOG_NAME = `${SITE_METADATA.title}のブログ`;

// A post is prerendered at deploy, where Void leaves a relative og:image as
// written, so a post's tags name the site's own origin.
export const SITE_ORIGIN = "https://imaim.ai";

/** The share card of the post `slug` in `posts`, or `undefined` for no such post. */
export function findPostCard(
  posts: readonly Post[],
  slug: string
): OgCardContent | undefined {
  const post = posts.find((candidate) => candidate.slug === slug);
  return post && { description: BLOG_NAME, title: post.title };
}

/** The post in `posts` served at `path`, with or without a trailing slash. */
export function findPostAt(
  posts: readonly Post[],
  path: string
): Post | undefined {
  const normalized = path.length > 1 ? path.replace(/\/+$/u, "") : path;
  return posts.find((post) => post.path === normalized);
}

/**
 * The Open Graph and X card tags for `post`, which replace the site's own by
 * property: its title and summary, its address, and its own share card.
 */
export function postHead(post: Post): HeadConfig {
  const image = `${SITE_ORIGIN}/og/${encodeURIComponent(post.slug)}`;
  return {
    meta: [
      { content: "article", property: "og:type" },
      { content: post.title, property: "og:title" },
      {
        content: post.description || BLOG_NAME,
        property: "og:description",
      },
      { content: `${SITE_ORIGIN}${post.path}`, property: "og:url" },
      { content: image, property: "og:image" },
      { content: `${post.title} | ${BLOG_NAME}`, property: "og:image:alt" },
      // One article:tag per tag would collapse to the last, because Void
      // keeps one meta tag per property, so the tags stay out of the head.
      { content: post.date, property: "article:published_time" },
    ],
  };
}
