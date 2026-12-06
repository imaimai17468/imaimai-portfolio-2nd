// Two documents share an element across a navigation when both give it the
// same view-transition-name. The name is a CSS identifier, so each is built
// from letters, digits and hyphens alone.

/**
 * The name the link to the page at `href` and that page's heading share, such
 * as `page-blog` for `/blog`, so the menu's label moves into the heading.
 */
export function pageTransitionName(href: string): string {
  const words = href.toLowerCase().match(/[a-z0-9]+/gu) ?? [];
  return ["page", ...words].join("-");
}

/**
 * The name a post's title shares between the list and the post. The title is
 * the one field both pages read, and a Japanese title is no CSS identifier,
 * so the name carries a hash of it (FNV-1a, 32 bits) in base 36.
 */
export function postTransitionName(title: string): string {
  let hash = 0x81_1c_9d_c5;
  for (const unit of new TextEncoder().encode(title)) {
    hash = Math.imul(hash ^ unit, 0x01_00_01_93) >>> 0;
  }
  return `post-${hash.toString(36)}`;
}
