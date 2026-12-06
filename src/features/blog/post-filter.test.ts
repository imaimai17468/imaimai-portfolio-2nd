import { describe, expect, it } from "vite-plus/test";
import { countTags, filterPosts, readFilter, writeFilter } from "./post-filter";
import type { Post } from "./posts";

const post = (
  slug: string,
  title: string,
  tags: string[],
  description = ""
): Post => ({
  date: "2026-12-06",
  description,
  path: `/blog/${slug}`,
  slug,
  tags,
  title,
});

const POSTS = [
  post("three", "Three.js の卓上メニュー", ["three.js", "react"], "3D の話"),
  post("void", "Void で作る", ["void", "react"]),
  post("audio", "音を鳴らす", ["audio"], "Web Audio API"),
];

const slugs = (posts: readonly Post[]) => posts.map(({ slug }) => slug);

describe(filterPosts, () => {
  it("should keep every post when nothing is set", () => {
    expect(slugs(filterPosts(POSTS, { query: "", tag: undefined }))).toEqual([
      "three",
      "void",
      "audio",
    ]);
  });

  it("should match the title, the description and the tags", () => {
    expect(
      slugs(filterPosts(POSTS, { query: "卓上", tag: undefined }))
    ).toEqual(["three"]);
    expect(
      slugs(filterPosts(POSTS, { query: "web audio", tag: undefined }))
    ).toEqual(["audio"]);
    expect(
      slugs(filterPosts(POSTS, { query: "void", tag: undefined }))
    ).toEqual(["void"]);
  });

  it("should read full-width and upper-case letters as their plain forms", () => {
    expect(
      slugs(filterPosts(POSTS, { query: "ＲＥＡＣＴ", tag: undefined }))
    ).toEqual(["three", "void"]);
  });

  it("should keep only the posts carrying the tag, and match the words among them", () => {
    expect(slugs(filterPosts(POSTS, { query: "", tag: "react" }))).toEqual([
      "three",
      "void",
    ]);
    expect(slugs(filterPosts(POSTS, { query: "void", tag: "react" }))).toEqual([
      "void",
    ]);
    expect(slugs(filterPosts(POSTS, { query: "音", tag: "react" }))).toEqual(
      []
    );
  });
});

describe(countTags, () => {
  it("should count each tag, most used first and then by name", () => {
    expect(countTags(POSTS)).toEqual([
      { count: 2, tag: "react" },
      { count: 1, tag: "audio" },
      { count: 1, tag: "three.js" },
      { count: 1, tag: "void" },
    ]);
  });
});

describe(readFilter, () => {
  it("should read the words from q and the tag from tag", () => {
    expect(readFilter("?q=void&tag=react")).toEqual({
      query: "void",
      tag: "react",
    });
  });

  it("should set no tag for a missing or blank one", () => {
    expect(readFilter("")).toEqual({ query: "", tag: undefined });
    expect(readFilter("?tag=")).toEqual({ query: "", tag: undefined });
  });
});

describe(writeFilter, () => {
  it("should name the words and the tag that are set", () => {
    expect(writeFilter({ query: "void", tag: "react" })).toBe(
      "?q=void&tag=react"
    );
    expect(writeFilter({ query: "  ", tag: "react" })).toBe("?tag=react");
  });

  it("should be empty where nothing is set", () => {
    expect(writeFilter({ query: "", tag: undefined })).toBe("");
  });
});
