import { describe, expect, it } from "vite-plus/test";
import {
  pageTransitionName,
  postTransitionName,
} from "./view-transition-names";

const IDENTIFIER = /^[a-z][a-z0-9-]*$/u;

describe(pageTransitionName, () => {
  it.each([
    ["/blog", "page-blog"],
    ["/blog/", "page-blog"],
    ["/Blog/Notes", "page-blog-notes"],
  ])("should name %s as %s", (href, name) => {
    expect(pageTransitionName(href)).toBe(name);
  });
});

describe(postTransitionName, () => {
  it("should give the same title the same name on both pages", () => {
    expect(postTransitionName("こんにちは")).toBe(
      postTransitionName("こんにちは")
    );
  });

  it("should give two titles two names", () => {
    expect(postTransitionName("こんにちは")).not.toBe(
      postTransitionName("こんばんは")
    );
  });

  it.each([["記事の見た目を確かめるための見本"], ["Hello, world!"], [""]])(
    "should build a CSS identifier from %s",
    (title) => {
      expect(postTransitionName(title)).toMatch(IDENTIFIER);
    }
  );
});
