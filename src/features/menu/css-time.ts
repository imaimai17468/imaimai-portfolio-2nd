const CSS_TIME = /^(-?(?:\d+\.?\d*|\.\d+))(ms|s)$/u;

/**
 * A CSS `<time>` such as `850ms` or `.85s`, in milliseconds, or 0 where
 * `value` is not one. The production build minifies `850ms` in the stylesheet
 * to `.85s`, so a value read from a custom property may come in either unit.
 */
export function readCssTime(value: string): number {
  const match = CSS_TIME.exec(value.trim());
  if (!match) return 0;
  const amount = Number(match[1]);
  return match[2] === "s" ? amount * 1000 : amount;
}
