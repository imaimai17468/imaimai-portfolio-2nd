import { describe, expect, it } from "vite-plus/test";
import { BLOG_NAME, findPostAt, findPostCard, postHead } from "./post-head";
import type { Post } from "./posts";

const POST: Post = {
  date: "2026-12-06",
  description: "はじめての記事",
  path: "/blog/hello",
  slug: "hello",
  tags: ["void"],
  title: "こんにちは",
};

describe(findPostCard, () => {
  it("should draw a post's title over the blog's name", () => {
    expect(findPostCard([POST], "hello")).toStrictEqual({
      description: BLOG_NAME,
      title: "こんにちは",
    });
  });

  it("should find no card for a slug no post has", () => {
    expect(findPostCard([POST], "missing")).toBeUndefined();
  });
});

describe(findPostAt, () => {
  it.each([["/blog/hello"], ["/blog/hello/"]])(
    "should find the post served at %s",
    (path) => {
      expect(findPostAt([POST], path)).toBe(POST);
    }
  );

  it.each([["/blog"], ["/"], ["/blog/missing"]])(
    "should find no post at %s",
    (path) => {
      expect(findPostAt([POST], path)).toBeUndefined();
    }
  );
});

describe(postHead, () => {
  it("should point the share tags at the post and its own card on the site's origin", () => {
    const meta = postHead(POST).meta ?? [];
    const byProperty = Object.fromEntries(
      meta.map((tag) => [tag.property, tag.content])
    );

    expect(byProperty).toMatchObject({
      "og:description": "はじめての記事",
      "og:image": "https://imaim.ai/og/hello",
      "og:title": "こんにちは",
      "og:type": "article",
      "og:url": "https://imaim.ai/blog/hello",
    });
  });

  it("should describe a post with no summary by the blog's name", () => {
    const meta = postHead({ ...POST, description: "" }).meta ?? [];

    expect(meta.find((tag) => tag.property === "og:description")?.content).toBe(
      BLOG_NAME
    );
  });
});
