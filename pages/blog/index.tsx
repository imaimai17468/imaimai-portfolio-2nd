import { POSTS } from "../../src/lib/blog/posts";
import { PostTags } from "./_components/PostTags";

export default function BlogPage() {
  return (
    <>
      <h1 className="blog-title">ブログ</h1>
      {POSTS.length === 0 ? (
        <p className="blog-empty">まだ記事はありません。</p>
      ) : (
        <ol className="post-list">
          {POSTS.map((post) => (
            <li key={post.path}>
              <a className="post-link" href={post.path}>
                <span className="post-link-title">{post.title}</span>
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
