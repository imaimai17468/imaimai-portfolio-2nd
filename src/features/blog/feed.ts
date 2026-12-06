import type { Post } from "./posts";

/** What the feed says about the blog itself. */
export interface FeedChannel {
  readonly description: string;
  readonly origin: string;
  readonly title: string;
}

/** Where the feed is served, which its own `atom:link` names. */
export const FEED_PATH = "/feed.xml";

const XML_ESCAPES: Readonly<Record<string, string>> = {
  '"': "&quot;",
  "&": "&amp;",
  "'": "&apos;",
  "<": "&lt;",
  ">": "&gt;",
};

const escapeXml = (text: string): string =>
  text.replaceAll(/["&'<>]/gu, (character) => XML_ESCAPES[character] ?? "");

// RSS dates are RFC 822; a post's date names a day, read as midnight UTC.
const rfc822 = (date: string): string =>
  new Date(`${date}T00:00:00Z`).toUTCString();

function renderItem(post: Post, origin: string): string {
  const link = `${origin}${post.path}`;
  return [
    "    <item>",
    `      <title>${escapeXml(post.title)}</title>`,
    `      <link>${escapeXml(link)}</link>`,
    `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
    `      <pubDate>${rfc822(post.date)}</pubDate>`,
    ...(post.description
      ? [`      <description>${escapeXml(post.description)}</description>`]
      : []),
    ...post.tags.map((tag) => `      <category>${escapeXml(tag)}</category>`),
    "    </item>",
  ].join("\n");
}

/**
 * The blog's RSS 2.0 feed for `posts`, newest first as they come. The feed's
 * build date is the newest post's, so the same posts give the same feed.
 */
export function renderFeed(
  posts: readonly Post[],
  channel: FeedChannel
): string {
  const newest = posts[0];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(channel.title)}</title>`,
    `    <link>${escapeXml(`${channel.origin}/blog`)}</link>`,
    `    <description>${escapeXml(channel.description)}</description>`,
    "    <language>ja</language>",
    `    <atom:link href="${escapeXml(`${channel.origin}${FEED_PATH}`)}" rel="self" type="application/rss+xml"/>`,
    ...(newest
      ? [`    <lastBuildDate>${rfc822(newest.date)}</lastBuildDate>`]
      : []),
    ...posts.map((post) => renderItem(post, channel.origin)),
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}
