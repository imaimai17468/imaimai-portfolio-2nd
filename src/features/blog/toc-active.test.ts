import { describe, expect, it } from "vite-plus/test";
import { pickCurrentHeading, scrollToReveal } from "./toc-active";

describe(pickCurrentHeading, () => {
  const tops = [
    { slug: "a", top: -400 },
    { slug: "b", top: 50 },
    { slug: "c", top: 500 },
  ];

  it("should pick the last heading above the reading line", () => {
    expect(pickCurrentHeading(tops, 100, { height: 800, isAtEnd: false })).toBe(
      "b"
    );
  });

  it("should pick the last heading on screen once the page is at its end", () => {
    expect(pickCurrentHeading(tops, 100, { height: 800, isAtEnd: true })).toBe(
      "c"
    );
  });

  it("should pick none above the first heading", () => {
    expect(
      pickCurrentHeading([{ slug: "a", top: 300 }], 100, {
        height: 800,
        isAtEnd: false,
      })
    ).toBeUndefined();
  });
});

describe(scrollToReveal, () => {
  const column = { columnHeight: 600, columnTop: 100, entryHeight: 20 };

  it("should leave the column where it is while the entry sits well inside it", () => {
    expect(
      scrollToReveal({ ...column, entryTop: 400, scrollTop: 0 }, 80)
    ).toBeUndefined();
  });

  it("should bring an entry below the column's view to its middle", () => {
    // The entry is 900px into the column's view, which is 600px tall.
    expect(
      scrollToReveal({ ...column, entryTop: 1000, scrollTop: 0 }, 80)
    ).toBe(610);
  });

  it("should bring an entry near the top edge back to the middle, stopping at the top", () => {
    expect(
      scrollToReveal({ ...column, entryTop: 120, scrollTop: 500 }, 80)
    ).toBe(230);
    expect(
      scrollToReveal({ ...column, entryTop: 120, scrollTop: 100 }, 80)
    ).toBe(0);
  });
});
