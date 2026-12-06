import { useFrontmatter } from "@void/md";
import type { ReactNode } from "react";
import { readPostMeta } from "../../src/lib/blog/posts";
import MathBlocks from "./_components/MathBlocks" with { island: "idle" };
import MenuBackLink from "./_components/MenuBackLink" with { island: "load" };
import MermaidBlocks from "./_components/MermaidBlocks" with { island: "idle" };
import { PostHeader } from "./_components/PostHeader";
import "@void/md/theme-content.css";
import "../../src/fonts/mplus3/mplus3.css";
import "./_components/blog.css";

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
