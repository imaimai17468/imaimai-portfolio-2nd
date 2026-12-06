/** The scheme a share card is drawn in, whatever the renderer's own preference is. */
export type ColorScheme = "light" | "dark";

// The stylesheet's one dark block: `:root` inside the media query, whose body
// holds declarations and comments but no braces. The pattern also reads the
// minified form the build ships.
const DARK_BLOCK =
  /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*(:root\s*\{[^}]*\})\s*\}/u;

/**
 * Rewrites the site's stylesheet `css` so it draws in `scheme` alone: the dark
 * block is dropped for light and applied unconditionally for dark. Answers
 * `undefined` where `css` holds no such block, so a change to the stylesheet
 * shows up as an error rather than as a card in the wrong colours.
 */
export function pinColorScheme(
  css: string,
  scheme: ColorScheme
): string | undefined {
  const match = DARK_BLOCK.exec(css);
  if (match === null) {
    return undefined;
  }
  return css.replace(DARK_BLOCK, scheme === "dark" ? (match[1] ?? "") : "");
}
