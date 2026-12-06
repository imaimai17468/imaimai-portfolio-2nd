import { describe, expect, it } from "vite-plus/test";
import { mermaidThemeVariables } from "./mermaid-theme";

const COLORS = {
  background: "#1d1d1d",
  border: "#3a3a3a",
  foreground: "#f9fafb",
  muted: "#a0a0a0",
  surface: "#262626",
};

describe(mermaidThemeVariables, () => {
  it("should draw nodes on the surface with the border tone and text in the text colour", () => {
    expect(mermaidThemeVariables(COLORS, '"M PLUS 3"')).toMatchObject({
      fontFamily: '"M PLUS 3"',
      lineColor: "#f9fafb",
      primaryBorderColor: "#3a3a3a",
      primaryColor: "#262626",
      primaryTextColor: "#f9fafb",
    });
  });
});
