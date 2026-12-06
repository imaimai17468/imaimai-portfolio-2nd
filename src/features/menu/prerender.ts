/**
 * The speculation rules that ask the browser to prerender the page at `href`
 * (https://developer.chrome.com/docs/web-platform/prerender-pages). A
 * prerendered page is ready when the link is followed, so the view transition
 * swaps to it without the old page holding its last frame while the new one
 * loads. A browser without the API ignores the rules.
 */
export function prerenderRules(href: string): string {
  return JSON.stringify({ prerender: [{ urls: [href] }] });
}
