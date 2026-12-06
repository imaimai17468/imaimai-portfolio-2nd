/** A post's tags after its date, each opening the list narrowed to it. */
export function PostTags({ tags }: { tags: readonly string[] }) {
  if (tags.length === 0) {
    return null;
  }
  return (
    <span className="post-tags">
      {tags.map((tag) => (
        <a
          key={tag}
          className="post-tag"
          href={`/blog?tag=${encodeURIComponent(tag)}`}
        >
          #{tag}
        </a>
      ))}
    </span>
  );
}
