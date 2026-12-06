/** The site tokens a diagram takes its colours from, by the role they play. */
export interface DiagramColors {
  readonly background: string;
  readonly border: string;
  readonly foreground: string;
  readonly muted: string;
  readonly surface: string;
}

/**
 * Mermaid's `base` theme variables for a diagram drawn in `colors`: nodes on
 * the surface tone with a border-tone edge, text and lines in the text
 * colour, and the blog's own family, so a diagram reads as part of the page.
 */
export function mermaidThemeVariables(
  colors: DiagramColors,
  fontFamily: string
): Record<string, string> {
  return {
    background: colors.background,
    clusterBkg: colors.background,
    clusterBorder: colors.border,
    edgeLabelBackground: colors.background,
    fontFamily,
    fontSize: "14px",
    lineColor: colors.foreground,
    mainBkg: colors.surface,
    nodeBorder: colors.border,
    noteBkgColor: colors.surface,
    noteBorderColor: colors.border,
    noteTextColor: colors.foreground,
    primaryBorderColor: colors.border,
    primaryColor: colors.surface,
    primaryTextColor: colors.foreground,
    secondaryColor: colors.background,
    secondaryTextColor: colors.muted,
    tertiaryColor: colors.background,
    textColor: colors.foreground,
    titleColor: colors.foreground,
  };
}
