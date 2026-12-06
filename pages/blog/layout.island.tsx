import { useFrontmatter } from "@void/md";
import type { ReactNode } from "react";
import { readPostMeta } from "../../src/lib/blog/posts";
import MenuBackLink from "./_components/MenuBackLink" with { island: "load" };
import { PostHeader } from "./_components/PostHeader";
import "@void/md/theme-content.css";
import "../../src/fonts/mplus3/mplus3.css";
import "./_components/blog.css";

// The blog's pages share this frame, rendered on the server; only its island
// runs in the browser. A post, the one page with a title and a date in its
// frontmatter, takes its header here and leads back to the list; the list
// leads back to the menu.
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
    </main>
  );
}
