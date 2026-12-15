/** What a link card shows of the page it links to, read from its OGP tags. */
export interface LinkCard {
  readonly description: string;
  readonly image?: string;
  readonly siteName: string;
  readonly title: string;
}

/** The cards of the links the posts carry, by URL. */
export type LinkCards = Readonly<Record<string, LinkCard>>;

const STANDALONE_URL = /^https?:\/\/\S+$/u;
const SELF_LINK = /^\[(https?:\/\/[^\s\]]+)\]\(\1\)$/u;
const FENCE = /^\s*(?:```|~~~)/u;

/**
 * The URLs that stand alone on a line of `markdown`, outside code blocks, in
 * the order they first appear. A post writes a link it wants as a card this
 * way, and @void/md renders such a line as a paragraph holding only the link.
 * A link whose text is its own URL, which a rich editor writes in place of a
 * bare one, renders the same paragraph, so it counts too.
 */
export function findStandaloneUrls(markdown: string): string[] {
  const urls = new Set<string>();
  let isInFence = false;
  for (const line of markdown.split("\n")) {
    if (FENCE.test(line)) {
      isInFence = !isInFence;
      continue;
    }
    const trimmed = line.trim();
    if (isInFence) continue;
    if (STANDALONE_URL.test(trimmed)) urls.add(trimmed);
    const selfLink = SELF_LINK.exec(trimmed)?.[1];
    if (selfLink) urls.add(selfLink);
  }
  return [...urls];
}

const CHARSET = /charset\s*=\s*["']?([\w-]+)/iu;

/**
 * The character set a page is written in: the one its `Content-Type` header
 * names, else the one a meta tag near the top of `head` names, else UTF-8.
 * Some shops still serve EUC-JP or Shift_JIS, which read as UTF-8 come out
 * garbled.
 */
export function pageCharset(contentType: string | null, head: string): string {
  const charset =
    CHARSET.exec(contentType ?? "")?.[1] ?? CHARSET.exec(head)?.[1];
  return (charset ?? "utf-8").toLowerCase();
}

const ENTITIES: Readonly<Record<string, string>> = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  nbsp: " ",
  quot: '"',
};

const decodeEntities = (text: string): string =>
  text.replaceAll(
    /&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/giu,
    (entity, decimal?: string, hex?: string, name?: string) => {
      if (decimal) return String.fromCodePoint(Number(decimal));
      if (hex) return String.fromCodePoint(Number.parseInt(hex, 16));
      return ENTITIES[name?.toLowerCase() ?? ""] ?? entity;
    }
  );

const META_TAG = /<meta\b[^>]*>/giu;
const ATTRIBUTE = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/gu;

// Each <meta> tag's property or name, lower-cased, against its content.
function readMetaTags(html: string): Map<string, string> {
  const tags = new Map<string, string>();
  for (const [tag] of html.matchAll(META_TAG)) {
    const attributes = new Map<string, string>();
    for (const [, name = "", double, single] of tag.matchAll(ATTRIBUTE)) {
      attributes.set(name.toLowerCase(), double ?? single ?? "");
    }
    const key = attributes.get("property") ?? attributes.get("name");
    const content = attributes.get("content");
    if (key && content !== undefined && !tags.has(key.toLowerCase())) {
      tags.set(key.toLowerCase(), decodeEntities(content).trim());
    }
  }
  return tags;
}

const TITLE_TAG = /<title[^>]*>([^<]*)<\/title>/iu;

/**
 * The card for the page at `pageUrl` whose HTML is `html`: its `og:title` (or
 * `<title>`), `og:description` (or `description`), `og:image` made absolute
 * against the page, and `og:site_name` (or the host). A page with no title at
 * all gives no card, so its link stays a plain link.
 */
// Amazon's product pages carry no OGP image; the product photo is the
// full-size image named on the page's main picture.
const PRODUCT_IMAGE = /data-old-hires="(https:[^"]+)"/u;

export function readLinkCard(
  html: string,
  pageUrl: string
): LinkCard | undefined {
  const tags = readMetaTags(html);
  const title =
    tags.get("og:title") ||
    tags.get("twitter:title") ||
    decodeEntities(TITLE_TAG.exec(html)?.[1] ?? "").trim();
  if (!title) return undefined;
  const imagePath =
    tags.get("og:image:secure_url") ||
    tags.get("og:image") ||
    tags.get("twitter:image") ||
    PRODUCT_IMAGE.exec(html)?.[1];
  const image = imagePath ? new URL(imagePath, pageUrl).href : undefined;
  return {
    description: tags.get("og:description") || tags.get("description") || "",
    ...(image && image.startsWith("https://") ? { image } : {}),
    siteName: tags.get("og:site_name") || new URL(pageUrl).host,
    title,
  };
}
