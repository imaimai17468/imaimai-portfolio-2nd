import type { VoidMdPage } from "@void/md/pages";
import { describe, expect, it } from "vite-plus/test";
import { findHeadings, parsePost, sortPosts } from "./posts";

const page = (
  path: string,
  frontmatter: Record<string, unknown>
): VoidMdPage => ({ frontmatter, headings: [], path, title: "" });

describe(parsePost, () => {
  it("should read a post's title, date, description and tags", () => {
    expect(
      parsePost(
        page("/blog/hello", {
          date: "2026-12-06",
          description: "はじめての記事",
          tags: ["void", "react"],
          title: "こんにちは",
        })
      )
    ).toStrictEqual({
      date: "2026-12-06",
      description: "はじめての記事",
      path: "/blog/hello",
      slug: "hello",
      tags: ["void", "react"],
      title: "こんにちは",
    });
  });

  it("should read the timestamp @void/md/pages turns a YAML date into", () => {
    expect(
      parsePost(
        page("/blog/hello", { date: "2026-12-06T00:00:00.000Z", title: "x" })
      )?.date
    ).toBe("2026-12-06");
  });

  it("should read a date YAML parsed as a Date", () => {
    expect(
      parsePost(
        page("/blog/hello", { date: new Date("2026-12-06"), title: "x" })
      )?.date
    ).toBe("2026-12-06");
  });

  it("should leave out tags that are not text, and default the description to empty", () => {
    expect(
      parsePost(
        page("/blog/hello", {
          date: "2026-12-06",
          tags: ["a", 1, ""],
          title: "x",
        })
      )
    ).toMatchObject({ description: "", tags: ["a"] });
  });

  it.each([
    [
      "a page outside /blog/",
      page("/about", { date: "2026-12-06", title: "x" }),
    ],
    [
      "a page nested deeper",
      page("/blog/a/b", { date: "2026-12-06", title: "x" }),
    ],
    ["a page with no title", page("/blog/hello", { date: "2026-12-06" })],
    ["a page with no date", page("/blog/hello", { title: "x" })],
    [
      "a page with a malformed date",
      page("/blog/hello", { date: "12/06", title: "x" }),
    ],
  ])("should read nothing from %s", (_name, mdPage) => {
    expect(parsePost(mdPage)).toBeUndefined();
  });
});

describe(sortPosts, () => {
  it("should list posts newest first, by title within a day, and skip other pages", () => {
    const posts = sortPosts([
      page("/blog/old", { date: "2026-01-01", title: "old" }),
      page("/blog/b", { date: "2026-12-06", title: "b" }),
      page("/about", { title: "about" }),
      page("/blog/a", { date: "2026-12-06", title: "a" }),
    ]);

    expect(posts.map((post) => post.slug)).toStrictEqual(["a", "b", "old"]);
  });
});

describe(findHeadings, () => {
  const post = {
    ...page("/blog/hello", { date: "2026-12-06", title: "こんにちは" }),
    headings: [
      { depth: 1, slug: "title", text: "こんにちは" },
      { depth: 2, slug: "first", text: "はじめに" },
      { depth: 3, slug: "detail", text: "詳しく" },
      { depth: 4, slug: "deeper", text: "さらに" },
      { depth: 2, slug: "", text: "id のない見出し" },
    ],
  };

  it("should list the level 2 and 3 headings of the post with that title", () => {
    expect(findHeadings([post], "こんにちは")).toEqual([
      { depth: 2, slug: "first", text: "はじめに" },
      { depth: 3, slug: "detail", text: "詳しく" },
    ]);
  });

  it("should list nothing for a title no post has", () => {
    expect(findHeadings([post], "ほかの記事")).toEqual([]);
  });
});
