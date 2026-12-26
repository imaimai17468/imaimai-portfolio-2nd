import { useFrontmatter } from "@void/md";
import type { ReactNode } from "react";
import { PostHeader } from "@/features/blog/post-header";
import { PostToc } from "@/features/blog/post-toc";
import { postHeadings, readPostMeta } from "@/features/blog/posts";
// Void finds a page's islands by reading the specifier as written, and it
// resolves a relative one but not the `@/` alias, so the islands are imported
// by their relative path.
import HeadingAnchors from "../../features/blog/heading-anchors" with {
  island: "load",
};
import LinkCards from "../../features/blog/link-cards" with {
  island: "load",
};
import MathBlocks from "../../features/blog/math-blocks" with {
  island: "idle",
};
import MenuBackLink from "../../features/blog/menu-back-link" with {
  island: "load",
};
import MermaidBlocks from "../../features/blog/mermaid-blocks" with {
  island: "idle",
};
import TocHighlight from "../../features/blog/toc-highlight" with {
  island: "idle",
};
import "@void/md/theme-content.css";
import "@/shared/fonts/mplus3/mplus3.css";
import "@/features/blog/blog.css";

// The blog's pages share this frame, rendered on the server; only its
// islands run in the browser. A bar along the top keeps the way back in reach
// however far the page scrolls: to the menu from the list, and to the list
// from a post. A post, the one page with a title and a date in its
// frontmatter, takes its header and its table of contents here, and draws its
// formulas and diagrams.
export default function BlogLayout({ children }: { children: ReactNode }) {
  const post = readPostMeta(useFrontmatter());
  if (!post) {
    return (
      <main className="blog">
        <div className="blog-bar">
          <MenuBackLink />
        </div>
        {children}
      </main>
    );
  }
  const headings = postHeadings(post.title);
  return (
    <main className="blog">
      <div className="blog-bar">
        <a className="blog-back" href="/blog">
          ← 記事の一覧
        </a>
      </div>
      <article className="post">
        <PostHeader {...post} />
        <PostToc headings={headings} />
        <div className="void-md post-body">{children}</div>
      </article>
      {headings.length > 0 && <TocHighlight />}
      <HeadingAnchors />
      <LinkCards />
      <MathBlocks />
      <MermaidBlocks />
    </main>
  );
}
