import { useSyncExternalStore } from "react";
import { postTransitionName } from "@/shared/lib/view-transition-names";
import { FEED_PATH } from "./feed";
import {
  countTags,
  filterPosts,
  type PostFilter,
  readFilter,
  writeFilter,
} from "./post-filter";
import { PostTags } from "./post-tags";
import type { Post } from "./posts";

// The list draws once per page, so its search box can take a fixed id. An id
// from `useId` differs between the server render and an island's hydration.
const SEARCH_ID = "post-search";

// The filter is the list URL's search string, which `replaceState` changes
// without an event, so the list keeps its own word to the readers of it.
const searchListeners = new Set<() => void>();

function subscribeSearch(listener: () => void) {
  searchListeners.add(listener);
  return () => {
    searchListeners.delete(listener);
  };
}

const readSearch = () => window.location.search;

// The server render draws the whole list, whatever the URL asks for.
const readServerSearch = () => "";

function replaceSearch(filter: PostFilter) {
  window.history.replaceState(
    window.history.state,
    "",
    `${window.location.pathname}${writeFilter(filter)}`
  );
  for (const listener of searchListeners) listener();
}

/**
 * The blog's list with its search box and tag list, an island so the two can
 * narrow the list as the reader types or picks a tag. The server draws every
 * post, so the list reads in full before any script runs. The filter lives in
 * the URL's `q` and `tag`, so a tag link from a post opens the list narrowed.
 */
export default function PostBrowser({ posts }: { posts: readonly Post[] }) {
  const filter = readFilter(
    useSyncExternalStore(subscribeSearch, readSearch, readServerSearch)
  );
  const update = replaceSearch;

  const tags = countTags(posts);
  const shown = filterPosts(posts, filter);
  const isFiltered = filter.query.trim() !== "" || filter.tag !== undefined;

  return (
    <div className="blog-columns">
      <aside className="blog-aside post-finder" aria-label="記事を探す">
        <div className="post-search">
          <label className="blog-aside-label" htmlFor={SEARCH_ID}>
            検索
          </label>
          <input
            id={SEARCH_ID}
            className="post-search-input"
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            value={filter.query}
            onChange={(event) =>
              update({ ...filter, query: event.target.value })
            }
          />
        </div>
        {tags.length > 0 && (
          <nav className="post-tag-filter" aria-label="タグ">
            <p className="blog-aside-label">タグ</p>
            <ul className="post-tag-list">
              <li>
                <button
                  type="button"
                  className="post-tag-button"
                  aria-pressed={filter.tag === undefined}
                  onClick={() => update({ ...filter, tag: undefined })}
                >
                  すべて
                  <span className="post-tag-count">{posts.length}</span>
                </button>
              </li>
              {tags.map(({ count, tag }) => (
                <li key={tag}>
                  <button
                    type="button"
                    className="post-tag-button"
                    aria-pressed={filter.tag === tag}
                    onClick={() =>
                      update({
                        ...filter,
                        tag: filter.tag === tag ? undefined : tag,
                      })
                    }
                  >
                    #{tag}
                    <span className="post-tag-count">{count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <a className="blog-feed" href={FEED_PATH}>
          RSS フィード
        </a>
      </aside>
      <div className="blog-main">
        <p className="post-count" aria-live="polite">
          {isFiltered ? `${shown.length} 件の記事` : ""}
        </p>
        {posts.length === 0 && (
          <p className="blog-empty">まだ記事はありません。</p>
        )}
        {posts.length > 0 && shown.length === 0 && (
          <p className="blog-empty">当てはまる記事はありません。</p>
        )}
        {shown.length > 0 && (
          <ol className="post-list">
            {shown.map((post) => (
              <li key={post.path}>
                <a className="post-link" href={post.path}>
                  <span
                    className="post-link-title"
                    style={{
                      viewTransitionName: postTransitionName(post.title),
                    }}
                  >
                    {post.title}
                  </span>
                  {post.description && (
                    <span className="post-link-description">
                      {post.description}
                    </span>
                  )}
                </a>
                <p className="post-meta">
                  <time dateTime={post.date}>
                    {post.date.replaceAll("-", ".")}
                  </time>
                  <PostTags tags={post.tags} />
                </p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
