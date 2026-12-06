/**
 * Whether following a back link to `href` should step back in history: when
 * the page before this one in the tab's history is `href` on this origin.
 * Stepping back restores that page from the back/forward cache as it was
 * left, so the menu can play its closing from where it opened, where a fresh
 * load would start it over. `previousUrl` is `undefined` where the browser
 * cannot tell what came before.
 */
export function shouldStepBack(
  previousUrl: string | undefined,
  href: string,
  origin: string
): boolean {
  if (previousUrl === undefined || previousUrl === "") return false;
  const previous = new URL(previousUrl);
  const target = new URL(href, origin);
  return (
    previous.origin === target.origin &&
    previous.pathname === target.pathname &&
    previous.search === target.search
  );
}
