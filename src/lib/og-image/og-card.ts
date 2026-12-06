import { html, raw } from "void/html";
import { pinColorScheme, type ColorScheme } from "./color-scheme";
import siteStyles from "../../styles.css?inline";

// Browser Run draws in the light scheme and a local Chromium follows the
// machine's, so the card names its scheme instead of inheriting one.
const CARD_SCHEME: ColorScheme = "light";

/** What a social preview card shows: the page's name over its summary. */
export interface OgCardContent {
  readonly description: string;
  readonly title: string;
}

/**
 * The card's markup, drawn with the site's own stylesheet so it takes the
 * tokens of `CARD_SCHEME`. Throws where the stylesheet no longer has the dark
 * block `pinColorScheme` rewrites. `origin` is where the avatar is served, because the
 * renderer loads the markup outside this site.
 */
export function ogCard({ description, title }: OgCardContent, origin: string) {
  const avatar = new URL("/avatar.png", origin).href;
  const styles = pinColorScheme(siteStyles, CARD_SCHEME);
  if (styles === undefined) {
    throw new Error(
      "og-card: src/styles.css has no dark block for the card to pin"
    );
  }
  return html`<style>
      ${raw(styles)} .og-card {
        display: flex;
        align-items: center;
        gap: 64px;
        height: 100%;
        padding: 0 96px;
        background: var(--table);
        color: var(--foreground);
      }
      .og-card img {
        flex: none;
        width: 240px;
        height: 240px;
        border-radius: 50%;
        background: var(--white);
      }
      .og-card h1 {
        margin: 0;
        font-size: 88px;
        font-weight: var(--font-weight-heading);
        line-height: 1.2;
      }
      .og-card p {
        margin: 24px 0 0;
        font-size: 36px;
        font-weight: var(--font-weight-body);
        line-height: 1.6;
        color: var(--muted-foreground);
      }
    </style>
    <main class="og-card">
      <img src="${avatar}" alt="" />
      <div>
        <h1>${title}</h1>
        <p>${description}</p>
      </div>
    </main>`;
}
