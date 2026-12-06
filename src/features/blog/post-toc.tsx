import type { TocHeading } from "./posts";

function TocLinks({ headings }: { headings: readonly TocHeading[] }) {
  return (
    <ol className="post-toc-list">
      {headings.map((heading) => (
        <li key={heading.slug} data-depth={heading.depth}>
          <a className="post-toc-link" href={`#${heading.slug}`}>
            {heading.text}
          </a>
        </li>
      ))}
    </ol>
  );
}

/**
 * A post's table of contents. A wide screen keeps it beside the body, where
 * it stays in view as the post scrolls; a narrow one folds it under the title,
 * where it opens on a tap. Only one of the two shows at a time, and the
 * folded one is named by its summary rather than as a second landmark.
 */
export function PostToc({ headings }: { headings: readonly TocHeading[] }) {
  return (
    <>
      <nav className="post-toc post-toc-aside" aria-label="目次">
        <p className="blog-aside-label">目次</p>
        <TocLinks headings={headings} />
      </nav>
      <details className="post-toc post-toc-details">
        <summary className="post-toc-summary">目次</summary>
        <TocLinks headings={headings} />
      </details>
    </>
  );
}
