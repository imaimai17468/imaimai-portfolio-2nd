import { Keyboard } from "lucide-react";
import type { ReactNode } from "react";
import { pageTransitionName } from "@/shared/lib/view-transition-names";

// The browser prerenders a post once the reader shows they mean to open it
// (a pointer resting on its link, or a tap starting), so the view transition
// swaps to a page that is already drawn, rather than holding the list's last
// frame while the post loads. A browser without the API ignores the rules.
const POST_PRERENDER_RULES = JSON.stringify({
  prerender: [
    { eagerness: "moderate", where: { href_matches: "/blog/:slug" } },
  ],
});

/** The blog list's heading, with the list and its finder as `children`. */
export function PostListPage({ children }: { children: ReactNode }) {
  return (
    <>
      <script
        type="speculationrules"
        // The rules are a constant this module writes, not text from a reader.
        dangerouslySetInnerHTML={{ __html: POST_PRERENDER_RULES }}
      />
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
      {children}
    </>
  );
}
