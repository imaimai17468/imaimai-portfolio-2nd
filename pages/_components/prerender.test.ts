import { describe, expect, it } from "vite-plus/test";
import { prerenderRules } from "./prerender";

describe(prerenderRules, () => {
  it("should ask to prerender the one page the link leads to", () => {
    expect(JSON.parse(prerenderRules("/blog"))).toStrictEqual({
      prerender: [{ urls: ["/blog"] }],
    });
  });
});
