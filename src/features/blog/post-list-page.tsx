import { Keyboard } from "lucide-react";
import type { ReactNode } from "react";
import { pageTransitionName } from "@/shared/lib/view-transition-names";

/** The blog list's heading, with the list and its finder as `children`. */
export function PostListPage({ children }: { children: ReactNode }) {
  return (
    <>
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
