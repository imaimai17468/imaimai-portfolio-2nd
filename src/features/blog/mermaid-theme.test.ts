import { describe, expect, it } from "vite-plus/test";
import { mermaidThemeVariables, mixRgb } from "./mermaid-theme";

const COLORS = {
  background: "rgb(0, 0, 0)",
  border: "rgb(58, 58, 58)",
  foreground: "rgb(200, 100, 0)",
  muted: "rgb(160, 160, 160)",
  surface: "rgb(38, 38, 38)",
};

describe(mermaidThemeVariables, () => {
  it("should draw nodes on the surface with the border tone and text in the text colour", () => {
    expect(mermaidThemeVariables(COLORS, '"M PLUS 3"')).toMatchObject({
      fontFamily: '"M PLUS 3"',
      lineColor: "rgb(200, 100, 0)",
      primaryBorderColor: "rgb(58, 58, 58)",
      primaryColor: "rgb(38, 38, 38)",
      primaryTextColor: "rgb(200, 100, 0)",
    });
  });
});

describe("mermaidThemeVariables charts", () => {
  it("should step pie slices from the text colour towards the background, largest first", () => {
    expect(mermaidThemeVariables(COLORS, "serif")).toMatchObject({
      pie1: "#582c00",
      pie4: "#100800",
      pie5: "#582c00",
      pieSectionTextColor: "rgb(200, 100, 0)",
    });
  });

  it("should draw bars in a mid tone and the line over them in the text colour", () => {
    expect(mermaidThemeVariables(COLORS, "serif")).toMatchObject({
      xyChart: { plotColorPalette: "#3c1e00, #c86400" },
    });
  });
});

describe(mixRgb, () => {
  it("should lay the given share of the top colour over the base", () => {
    expect(mixRgb("rgb(200, 100, 0)", "rgb(0, 0, 100)", 0.5)).toBe("#643232");
  });

  it("should return the top colour when either is not written as rgb()", () => {
    expect(mixRgb("oklab(0.5 0 0)", "rgb(0, 0, 0)", 0.5)).toBe(
      "oklab(0.5 0 0)"
    );
  });
});
