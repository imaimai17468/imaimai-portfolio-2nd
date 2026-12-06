import { Keyboard } from "lucide-react";
import {
  pageTransitionName,
  postTransitionName,
} from "@/shared/lib/view-transition-names";
import { PostTags } from "./post-tags";
import { POSTS } from "./posts";

export function PostListPage() {
  return (
    <>
      {/* The menu's blog icon and title arrive here through the view
          transition, so each part carries the name the menu gave it. */}
      <h1 className="blog-title">
        <Keyboard
          className="blog-title-icon"
          aria-hidden="true"
          strokeWidth={1.5}
          style={{ viewTransitionName: `${pageTransitionName("/blog")}-icon` }}
        />
        <span
          className="blog-title-text"
          style={{ viewTransitionName: pageTransitionName("/blog") }}
        >
          ブログ
        </span>
      </h1>
      {POSTS.length === 0 ? (
        <p className="blog-empty">まだ記事はありません。</p>
      ) : (
        <ol className="post-list">
          {POSTS.map((post) => (
            <li key={post.path}>
              <a className="post-link" href={post.path}>
                <span
                  className="post-link-title"
                  style={{ viewTransitionName: postTransitionName(post.title) }}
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
    </>
  );
}
