/** The site tokens a diagram takes its colours from, by the role they play. */
export interface DiagramColors {
  readonly background: string;
  readonly border: string;
  readonly foreground: string;
  readonly muted: string;
  readonly surface: string;
}

// How much of the text colour each pie slice mixes into the page background,
// from the largest slice down. The steps stay in the dark half, so the slice
// labels, drawn in the text colour, stay readable on every slice.
const PIE_STEPS = [0.44, 0.3, 0.18, 0.08] as const;

// A bar chart's bars take a mid tone, and a line drawn over them the text colour.
const BAR_STEP = 0.3;

function parseRgb(
  color: string
): readonly [number, number, number] | undefined {
  const match = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(color);
  if (!match) return undefined;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function toHex(channels: readonly number[]): string {
  return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

/**
 * `amount` of `top` laid over `base`, as `#rrggbb`, the form a chart's colour
 * list takes because Mermaid splits that list at its commas. A colour that is
 * not written as `rgb()` comes back as `top` unchanged.
 */
export function mixRgb(top: string, base: string, amount: number): string {
  const over = parseRgb(top);
  const under = parseRgb(base);
  if (!over || !under) return top;
  return toHex(
    over.map((channel, index) =>
      Math.round(channel * amount + (under[index] ?? 0) * (1 - amount))
    )
  );
}

/**
 * Mermaid's `base` theme variables for a diagram drawn in `colors`: nodes on
 * the surface tone with a border-tone edge, text and lines in the text
 * colour, and the blog's own family, so a diagram reads as part of the page.
 * Pie slices and bars are steps between the text colour and the background,
 * because the site has no chart colours; a slice's label and the legend tell
 * the slices apart where the steps are close.
 */
export function mermaidThemeVariables(
  colors: DiagramColors,
  fontFamily: string
): Record<string, unknown> {
  const tone = (amount: number) =>
    mixRgb(colors.foreground, colors.background, amount);
  const pieColors = Object.fromEntries(
    Array.from({ length: 12 }, (_, index) => [
      `pie${index + 1}`,
      tone(PIE_STEPS[index % PIE_STEPS.length] ?? 0),
    ])
  );
  return {
    ...pieColors,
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
    pieOuterStrokeColor: colors.border,
    pieSectionTextColor: colors.foreground,
    pieStrokeColor: colors.background,
    pieTitleTextColor: colors.foreground,
    primaryBorderColor: colors.border,
    primaryColor: colors.surface,
    primaryTextColor: colors.foreground,
    secondaryColor: colors.background,
    secondaryTextColor: colors.muted,
    tertiaryColor: colors.background,
    textColor: colors.foreground,
    titleColor: colors.foreground,
    xyChart: {
      backgroundColor: colors.background,
      plotColorPalette: `${tone(BAR_STEP)}, ${tone(1)}`,
      titleColor: colors.foreground,
      xAxisLabelColor: colors.foreground,
      xAxisLineColor: colors.border,
      xAxisTickColor: colors.border,
      xAxisTitleColor: colors.foreground,
      yAxisLabelColor: colors.foreground,
      yAxisLineColor: colors.border,
      yAxisTickColor: colors.border,
      yAxisTitleColor: colors.foreground,
    },
  };
}
