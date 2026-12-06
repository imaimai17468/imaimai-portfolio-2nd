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

// The title's size steps down as it grows, so a post's long title still fits
// in three lines beside the avatar. Counted in characters, the unit a
// Japanese title is measured in.
const TITLE_SIZES = [
  { maxLength: 12, px: 88 },
  { maxLength: 20, px: 72 },
  { maxLength: 32, px: 60 },
] as const;
const SMALLEST_TITLE_PX = 52;

/** The font size in pixels the card draws `title` at. */
export function pickTitleSize(title: string): number {
  const length = Array.from(title).length;
  return (
    TITLE_SIZES.find((size) => length <= size.maxLength)?.px ??
    SMALLEST_TITLE_PX
  );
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
        display: -webkit-box;
        margin: 0;
        overflow: hidden;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 3;
        font-size: ${pickTitleSize(title)}px;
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
