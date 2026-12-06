import { describe, expect, it } from "vite-plus/test";
import { renderFeed } from "./feed";
import type { Post } from "./posts";

const CHANNEL = {
  description: "imaimai17468のブログ",
  origin: "https://imaim.ai",
  title: "imaimai17468のブログ",
};

const post = (overrides: Partial<Post>): Post => ({
  date: "2026-12-06",
  description: "",
  path: "/blog/hello",
  slug: "hello",
  tags: [],
  title: "こんにちは",
  ...overrides,
});

describe(renderFeed, () => {
  it("should list each post with its absolute link, its date and its tags", () => {
    const feed = renderFeed(
      [post({ description: "はじめての記事", tags: ["void", "react"] })],
      CHANNEL
    );
    expect(feed).toContain("<link>https://imaim.ai/blog/hello</link>");
    expect(feed).toContain(
      '<guid isPermaLink="true">https://imaim.ai/blog/hello</guid>'
    );
    expect(feed).toContain("<pubDate>Sun, 06 Dec 2026 00:00:00 GMT</pubDate>");
    expect(feed).toContain("<description>はじめての記事</description>");
    expect(feed).toContain("<category>void</category>");
    expect(feed).toContain("<category>react</category>");
  });

  it("should name itself and date the feed by the newest post", () => {
    const feed = renderFeed(
      [post({ date: "2026-12-07", path: "/blog/b" }), post({})],
      CHANNEL
    );
    expect(feed).toContain(
      '<atom:link href="https://imaim.ai/feed.xml" rel="self" type="application/rss+xml"/>'
    );
    expect(feed).toContain(
      "<lastBuildDate>Mon, 07 Dec 2026 00:00:00 GMT</lastBuildDate>"
    );
    expect(feed.indexOf("/blog/b")).toBeLessThan(feed.indexOf("/blog/hello"));
  });

  it("should escape the characters XML reserves", () => {
    expect(renderFeed([post({ title: `A & B <"C">` })], CHANNEL)).toContain(
      "<title>A &amp; B &lt;&quot;C&quot;&gt;</title>"
    );
  });

  it("should leave out the description of a post without one, and the build date of an empty feed", () => {
    const empty = renderFeed([], CHANNEL);
    expect(empty).not.toContain("<lastBuildDate>");
    expect(empty).not.toContain("<item>");
    expect(renderFeed([post({})], CHANNEL)).not.toContain(
      "<description></description>"
    );
  });
});
