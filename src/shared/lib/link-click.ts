/** The parts of a click that decide whether the page may take it over. */
export interface ClickModifiers {
  readonly altKey: boolean;
  readonly button: number;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly shiftKey: boolean;
}

/**
 * Whether a click on a link is a plain primary click, which the menu turns
 * into its opening before following the link. A click with a modifier or
 * another button asks the browser for a new tab or window, so it stays the
 * browser's.
 */
export function isPlainClick(click: ClickModifiers): boolean {
  return (
    click.button === 0 &&
    !click.altKey &&
    !click.ctrlKey &&
    !click.metaKey &&
    !click.shiftKey
  );
}
