import { describe, expect, it } from "vite-plus/test";
import { pickTitleSize } from "./og-card";

describe(pickTitleSize, () => {
  it.each([
    ["imaimai17468", 88],
    ["Void でブログを書きはじめた話です", 72],
    ["Three.js で机の上にメニューを並べた話", 60],
    [
      "とても長いタイトルの記事がカードからはみ出さないことを確かめるための見出しです",
      52,
    ],
  ])("should draw %s at %ipx", (title, px) => {
    expect(pickTitleSize(title)).toBe(px);
  });
});
