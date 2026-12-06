import { describe, expect, it } from "vite-plus/test";
import { readCssTime } from "./css-time";

describe(readCssTime, () => {
  it("should read milliseconds as written", () => {
    expect(readCssTime("850ms")).toBe(850);
  });

  it("should read seconds, as the minified stylesheet writes them, in milliseconds", () => {
    expect(readCssTime(".85s")).toBe(850);
    expect(readCssTime(" 1.5s ")).toBe(1500);
  });

  it("should read anything else as 0", () => {
    expect(readCssTime("")).toBe(0);
    expect(readCssTime("850")).toBe(0);
    expect(readCssTime("fast")).toBe(0);
  });
});
