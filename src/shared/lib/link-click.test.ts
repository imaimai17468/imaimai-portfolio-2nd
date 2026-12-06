import { describe, expect, it } from "vite-plus/test";
import { isPlainClick } from "./link-click";

const PLAIN = {
  altKey: false,
  button: 0,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
};

describe(isPlainClick, () => {
  it("should take over a plain primary click", () => {
    expect(isPlainClick(PLAIN)).toBe(true);
  });

  it.each([
    ["the middle button", { ...PLAIN, button: 1 }],
    ["Command", { ...PLAIN, metaKey: true }],
    ["Control", { ...PLAIN, ctrlKey: true }],
    ["Shift", { ...PLAIN, shiftKey: true }],
    ["Option", { ...PLAIN, altKey: true }],
  ])("should leave a click with %s to the browser", (_name, click) => {
    expect(isPlainClick(click)).toBe(false);
  });
});
