// Writes src/features/blog/link-cards.json, the card of each URL a post
// writes alone on a line: its title, description, image and site name, read
// from the page's OGP tags. Run it after adding such a link to a post:
//
//     mise exec -- pnpm run link-cards            # fetch the new URLs only
//     mise exec -- pnpm run link-cards --refresh  # fetch every URL again
//
// The site serves the JSON as it is, so a page is fetched here, once, rather
// than by the Worker or by each reader's browser. A URL no post uses any more
// drops out of the file.
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  findStandaloneUrls,
  type LinkCard,
  pageCharset,
  readLinkCard,
} from "../src/features/blog/link-card.ts";

const POSTS_DIR = "src/pages/blog";
const OUTPUT = "src/features/blog/link-cards.json";
const TIMEOUT_MS = 10_000;

async function readExisting(): Promise<Record<string, LinkCard>> {
  try {
    return JSON.parse(await readFile(OUTPUT, "utf8"));
  } catch {
    return {};
  }
}

async function fetchCard(url: string): Promise<LinkCard | undefined> {
  const response = await fetch(url, {
    headers: {
      Accept: "text/html",
      "User-Agent": "Mozilla/5.0 (compatible; link-card-fetcher)",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const bytes = await response.arrayBuffer();
  const head = new TextDecoder("latin1").decode(bytes.slice(0, 4096));
  const charset = pageCharset(response.headers.get("content-type"), head);
  const html = new TextDecoder(charset).decode(bytes);
  return readLinkCard(html, response.url || url);
}

const files = (await readdir(POSTS_DIR)).filter((file) => file.endsWith(".md"));
const markdowns = await Promise.all(
  files.map((file) => readFile(path.join(POSTS_DIR, file), "utf8"))
);
const urls = [...new Set(markdowns.flatMap(findStandaloneUrls))].toSorted(
  (a, b) => a.localeCompare(b)
);

const isRefresh = process.argv.includes("--refresh");
const existing = await readExisting();

// A known card is kept unless --refresh asks for every page again, and a page
// that fails to load keeps the card it had.
async function cardFor(url: string): Promise<LinkCard | undefined> {
  const known = existing[url];
  if (known && !isRefresh) return known;
  try {
    const card = await fetchCard(url);
    console.log(
      card ? `fetched  ${url}` : `no title ${url} (stays a plain link)`
    );
    return card;
  } catch (error) {
    console.warn(`failed   ${url}: ${String(error)}`);
    return known;
  }
}

const results = await Promise.all(urls.map(cardFor));
const cards = Object.fromEntries(
  urls.flatMap((url, index) => {
    const card = results[index];
    return card ? [[url, card]] : [];
  })
);

await writeFile(OUTPUT, `${JSON.stringify(cards, null, 2)}\n`);
console.log(`${Object.keys(cards).length} cards in ${OUTPUT}`);
