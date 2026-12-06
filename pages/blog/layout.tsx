import { useFrontmatter } from "@void/md";
import type { ReactNode } from "react";
import { readPostMeta } from "../../src/lib/blog/posts";
import { isPlainClick } from "../../src/lib/navigation/link-click";
import { shouldStepBack } from "./_components/back-link";
import { PostHeader } from "./_components/PostHeader";
import "@void/md/theme-content.css";
import "../../src/fonts/mplus3/mplus3.css";
import "./_components/blog.css";

interface NavigationHistory {
  readonly navigation?: {
    readonly currentEntry: { readonly index: number } | null;
    entries(): readonly { readonly url: string | null }[];
  };
}

// The page before this one in the tab's history, read from the Navigation API
// where the browser has it. Without it the referrer stands in, but only when
// the tab has a page to go back to, since a link opened in a new tab still
// names the menu as its referrer.
function readPreviousUrl(): string | undefined {
  const { navigation } = window as Window & NavigationHistory;
  if (navigation) {
    const index = navigation.currentEntry?.index ?? 0;
    return navigation.entries()[index - 1]?.url ?? undefined;
  }
  return window.history.length > 1 ? document.referrer : undefined;
}

// The blog's pages share this frame. A post, the one page with a title and a
// date in its frontmatter, takes its header here and leads back to the list;
// the list leads back to the menu.
export default function BlogLayout({ children }: { children: ReactNode }) {
  const post = readPostMeta(useFrontmatter());
  return (
    <main className="blog">
      <a
        className="blog-back"
        href={post ? "/blog" : "/"}
        onClick={(event) => {
          // Back to the menu it came from, the list steps back in history, so
          // the menu closes from where it opened onto the blog.
          if (post || !isPlainClick(event)) return;
          if (!shouldStepBack(readPreviousUrl(), "/", window.location.origin))
            return;
          event.preventDefault();
          window.history.back();
        }}
      >
        {post ? "← 記事の一覧" : "← メニュー"}
      </a>
      {post ? (
        <article>
          <PostHeader {...post} />
          <div className="void-md post-body">{children}</div>
        </article>
      ) : (
        children
      )}
    </main>
  );
}
