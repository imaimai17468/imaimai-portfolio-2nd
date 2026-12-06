import type { VoidMdPage } from "@void/md/pages";
import pages from "@void/md/pages";

/** One blog post as the list and the share card read it from its frontmatter. */
export interface Post {
  readonly date: string;
  readonly description: string;
  readonly path: string;
  readonly slug: string;
  readonly tags: readonly string[];
  readonly title: string;
}

const POST_PATH = /^\/blog\/(?<slug>[^/]+)$/u;
// A date alone, or the start of the timestamp @void/md/pages turns a YAML
// date into (`2026-12-06T00:00:00.000Z`, midnight UTC).
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(?:T[\d:.]+Z)?$/u;

// YAML reads an unquoted `2026-12-06` as a date, and a quoted one as text.
const readDate = (value: unknown): string | undefined => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return typeof value === "string" && ISO_DATE.test(value)
    ? value.slice(0, 10)
    : undefined;
};

const readTags = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter(
        (tag): tag is string => typeof tag === "string" && tag !== ""
      )
    : [];

/** What a post's frontmatter says about it, without where it is served. */
export type PostMeta = Omit<Post, "path" | "slug">;

/**
 * Reads a post's `title`, `date` (YYYY-MM-DD), `description` and `tags` from
 * `frontmatter`, or `undefined` where the title or the date is missing.
 */
export function readPostMeta(
  frontmatter: Record<string, unknown>
): PostMeta | undefined {
  const { description, title } = frontmatter;
  const date = readDate(frontmatter.date);
  if (typeof title !== "string" || date === undefined) {
    return undefined;
  }
  return {
    date,
    description: typeof description === "string" ? description : "",
    tags: readTags(frontmatter.tags),
    title,
  };
}

/**
 * Reads a Markdown page as a post: a page directly under `/blog/` whose
 * frontmatter has a `title` and a `date` (YYYY-MM-DD). Answers `undefined`
 * for any other page, so a page missing either field stays off the list.
 */
export function parsePost(page: VoidMdPage): Post | undefined {
  const slug = POST_PATH.exec(page.path)?.groups?.slug;
  const meta = readPostMeta(page.frontmatter);
  return slug === undefined || meta === undefined
    ? undefined
    : { ...meta, path: page.path, slug };
}

/** Every post in `mdPages`, newest first, and by title within one day. */
export function sortPosts(mdPages: readonly VoidMdPage[]): Post[] {
  return mdPages
    .flatMap((page) => parsePost(page) ?? [])
    .toSorted(
      (a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title)
    );
}

/** A heading of a post's table of contents: its level, anchor and text. */
export interface TocHeading {
  readonly depth: number;
  readonly slug: string;
  readonly text: string;
}

// The table of contents lists the sections and their subsections; the title
// is drawn above it and deeper levels would crowd it.
const TOC_DEPTHS = new Set([2, 3]);

/**
 * The level 2 and 3 headings of the post in `mdPages` titled `title`, in the
 * order they appear, or none where no post has that title.
 */
export function findHeadings(
  mdPages: readonly VoidMdPage[],
  title: string
): TocHeading[] {
  const page = mdPages.find(
    (candidate) => parsePost(candidate)?.title === title
  );
  return (page?.headings ?? []).filter(
    (heading) => TOC_DEPTHS.has(heading.depth) && heading.slug !== ""
  );
}

/** The site's posts, newest first. */
export const POSTS: readonly Post[] = sortPosts(pages);

/** The table of contents of the site's post titled `title`. */
export const postHeadings = (title: string): TocHeading[] =>
  findHeadings(pages, title);
