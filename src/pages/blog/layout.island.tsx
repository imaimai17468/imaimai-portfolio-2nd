import { useFrontmatter } from "@void/md";
import type { ReactNode } from "react";
import { PostHeader } from "@/features/blog/post-header";
import { readPostMeta } from "@/features/blog/posts";
// Void finds a page's islands by reading the specifier as written, and it
// resolves a relative one but not the `@/` alias, so the islands are imported
// by their relative path.
import MathBlocks from "../../features/blog/math-blocks" with {
  island: "idle",
};
import MenuBackLink from "../../features/blog/menu-back-link" with {
  island: "load",
};
import MermaidBlocks from "../../features/blog/mermaid-blocks" with {
  island: "idle",
};
import "@void/md/theme-content.css";
import "@/shared/fonts/mplus3/mplus3.css";
import "@/features/blog/blog.css";

// The blog's pages share this frame, rendered on the server; only its
// islands run in the browser. A post, the one page with a title and a date in
// its frontmatter, takes its header here, leads back to the list, and draws
// its formulas and diagrams; the list leads back to the menu.
export default function BlogLayout({ children }: { children: ReactNode }) {
  const post = readPostMeta(useFrontmatter());
  if (!post) {
    return (
      <main className="blog">
        <MenuBackLink />
        {children}
      </main>
    );
  }
  return (
    <main className="blog">
      <a className="blog-back" href="/blog">
        ← 記事の一覧
      </a>
      <article>
        <PostHeader {...post} />
        <div className="void-md post-body">{children}</div>
      </article>
      <MathBlocks />
      <MermaidBlocks />
    </main>
  );
}
