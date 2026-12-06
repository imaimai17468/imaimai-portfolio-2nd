import type { Post } from "./posts";

/** A tag and how many posts carry it. */
export interface TagCount {
  readonly count: number;
  readonly tag: string;
}

/** What the list shows: the posts matching `query`, carrying `tag` if set. */
export interface PostFilter {
  readonly query: string;
  readonly tag: string | undefined;
}

// Full-width and half-width forms, and upper and lower case, read as one, so
// "Ｒｅａｃｔ" finds "react".
const fold = (text: string): string => text.normalize("NFKC").toLowerCase();

/**
 * The posts whose title, description or tags contain every word of
 * `filter.query`, and that carry `filter.tag` where one is set, in their
 * order in `posts`.
 */
export function filterPosts(
  posts: readonly Post[],
  filter: PostFilter
): Post[] {
  const words = fold(filter.query).split(/\s+/u).filter(Boolean);
  return posts.filter((post) => {
    if (filter.tag !== undefined && !post.tags.includes(filter.tag)) {
      return false;
    }
    const haystack = fold(
      [post.title, post.description, ...post.tags].join(" ")
    );
    return words.every((word) => haystack.includes(word));
  });
}

/** Every tag in `posts` with its count, most used first, then by name. */
export function countTags(posts: readonly Post[]): TagCount[] {
  const counts = new Map<string, number>();
  for (const tag of posts.flatMap((post) => post.tags)) {
    counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts]
    .map(([tag, count]) => ({ count, tag }))
    .toSorted((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/**
 * The filter a list URL's search string names: `q` for the words and `tag`
 * for the tag. A blank `tag` sets none.
 */
export function readFilter(search: string): PostFilter {
  const params = new URLSearchParams(search);
  const tag = params.get("tag");
  return { query: params.get("q") ?? "", tag: tag ? tag : undefined };
}

/** The search string that names `filter`, empty where it filters nothing. */
export function writeFilter(filter: PostFilter): string {
  const params = new URLSearchParams();
  if (filter.query.trim() !== "") params.set("q", filter.query);
  if (filter.tag !== undefined) params.set("tag", filter.tag);
  const search = params.toString();
  return search === "" ? "" : `?${search}`;
}
