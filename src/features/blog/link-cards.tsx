import { useEffect } from "react";
import type { LinkCard, LinkCards as Cards } from "./link-card";
import cardData from "./link-cards.json";

const CARDS: Cards = cardData;

// The paragraph @void/md writes for a URL alone on its line: one link, whose
// text is the URL itself.
function standaloneLink(paragraph: HTMLElement): HTMLAnchorElement | undefined {
  const link = paragraph.firstElementChild;
  if (
    paragraph.childElementCount !== 1 ||
    !(link instanceof HTMLAnchorElement) ||
    paragraph.textContent?.trim() !== link.getAttribute("href")
  ) {
    return undefined;
  }
  return link;
}

function span(className: string, text: string): HTMLSpanElement {
  const element = document.createElement("span");
  element.className = className;
  element.textContent = text;
  return element;
}

// The card is built from text nodes and attributes alone, since its words
// come from other sites' pages.
function buildCard(href: string, card: LinkCard): HTMLAnchorElement {
  const anchor = document.createElement("a");
  anchor.className = "link-card";
  anchor.href = href;
  anchor.target = "_blank";
  anchor.rel = "noreferrer";
  const text = document.createElement("span");
  text.className = "link-card-text";
  text.appendChild(span("link-card-title", card.title));
  if (card.description) {
    text.appendChild(span("link-card-description", card.description));
  }
  text.appendChild(span("link-card-site", card.siteName));
  anchor.appendChild(text);
  if (card.image) {
    const image = document.createElement("img");
    image.className = "link-card-image";
    image.src = card.image;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    image.referrerPolicy = "no-referrer";
    image.addEventListener("error", () => image.remove(), { once: true });
    anchor.appendChild(image);
  }
  return anchor;
}

/**
 * Turns each URL a post writes alone on a line into a card showing the linked
 * page's title, description, site and image. The cards come from
 * `link-cards.json`, which `pnpm run link-cards` writes, so nothing is fetched
 * while a reader views the post; a URL missing from it stays a plain link,
 * as it is before this island hydrates. It renders nothing of its own.
 */
export default function LinkCards() {
  useEffect(() => {
    const replaced: { card: HTMLElement; paragraph: HTMLElement }[] = [];
    for (const paragraph of document.querySelectorAll<HTMLElement>(
      ".post-body p"
    )) {
      const link = standaloneLink(paragraph);
      const href = link?.getAttribute("href");
      const card = href ? CARDS[href] : undefined;
      if (!href || !card) continue;
      const element = buildCard(href, card);
      paragraph.parentNode?.insertBefore(element, paragraph.nextSibling);
      paragraph.hidden = true;
      replaced.push({ card: element, paragraph });
    }
    return () => {
      for (const { card, paragraph } of replaced) {
        card.remove();
        paragraph.hidden = false;
      }
    };
  }, []);

  return null;
}
