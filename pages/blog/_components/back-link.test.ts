import { describe, expect, it } from "vite-plus/test";
import { shouldStepBack } from "./back-link";

const ORIGIN = "https://imaim.ai";

describe(shouldStepBack, () => {
  it("should step back when the menu is the page before this one", () => {
    expect(shouldStepBack("https://imaim.ai/", "/", ORIGIN)).toBe(true);
  });

  it.each([
    ["no page before this one", undefined],
    ["a page the browser does not name", ""],
    ["another page of this site", "https://imaim.ai/blog/hello"],
    ["the menu with a query", "https://imaim.ai/?from=x"],
    ["another site", "https://example.com/"],
  ])("should load the link when there is %s", (_name, previous) => {
    expect(shouldStepBack(previous, "/", ORIGIN)).toBe(false);
  });
});
