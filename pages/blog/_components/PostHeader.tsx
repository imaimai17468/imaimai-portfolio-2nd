import type { PostMeta } from "../../../src/lib/blog/posts";
import { postTransitionName } from "../../../src/lib/view-transition/names";
import { PostTags } from "./PostTags";

/** A post's title, date and tags, drawn above its body from its frontmatter. */
export function PostHeader({ date, tags, title }: PostMeta) {
  return (
    <header className="post-header">
      <h1
        className="post-title"
        style={{ viewTransitionName: postTransitionName(title) }}
      >
        {title}
      </h1>
      <p className="post-meta">
        <time dateTime={date}>{date.replaceAll("-", ".")}</time>
        <PostTags tags={tags} />
      </p>
    </header>
  );
}
