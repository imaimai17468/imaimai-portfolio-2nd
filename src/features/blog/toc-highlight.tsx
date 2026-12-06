import { useEffect } from "react";
import { pickCurrentHeading, scrollToReveal } from "./toc-active";

// A heading counts as the start of the section being read once its top rises
// past this line, a little below the sticky bar.
const READING_LINE = 120;

// How close to the side column's top or bottom edge a marked entry may come
// before the column scrolls to bring it back to the middle.
const REVEAL_MARGIN = 48;

/**
 * Marks the table of contents entry of the section being read, with
 * `aria-current`, and keeps it in view where the side column is taller than
 * the screen and scrolls on its own. The marked section is the last one whose
 * heading has passed the reading line, read again on each frame the page
 * scrolls, so a jump of any distance lands on the right entry. The table works
 * as plain links before this island hydrates. It renders nothing of its own.
 */
export default function TocHighlight() {
  useEffect(() => {
    const headings = [
      ...document.querySelectorAll<HTMLElement>(".post-body :is(h2, h3)[id]"),
    ];
    const links = [
      ...document.querySelectorAll<HTMLAnchorElement>(".post-toc-link"),
    ];
    if (headings.length === 0 || links.length === 0) return;
    const column = document.querySelector<HTMLElement>(".post-toc-aside");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let active: string | undefined;
    let frame = 0;

    function reveal(link: HTMLElement) {
      if (!column || !column.contains(link)) return;
      const entry = link.getBoundingClientRect();
      const top = scrollToReveal(
        {
          columnHeight: column.clientHeight,
          columnTop: column.getBoundingClientRect().top,
          entryHeight: entry.height,
          entryTop: entry.top,
          scrollTop: column.scrollTop,
        },
        REVEAL_MARGIN
      );
      if (top === undefined) return;
      column.scrollTo({ behavior: motion.matches ? "auto" : "smooth", top });
    }

    function mark(next: string | undefined) {
      if (next === active) return;
      active = next;
      for (const link of links) {
        if (link.getAttribute("href") === `#${next}`) {
          link.setAttribute("aria-current", "true");
          reveal(link);
        } else {
          link.removeAttribute("aria-current");
        }
      }
    }

    function update() {
      frame = 0;
      const { documentElement } = document;
      mark(
        pickCurrentHeading(
          headings.map((heading) => ({
            slug: heading.id,
            top: heading.getBoundingClientRect().top,
          })),
          READING_LINE,
          {
            height: window.innerHeight,
            isAtEnd:
              window.scrollY + window.innerHeight >=
              documentElement.scrollHeight - 2,
          }
        )
      );
    }

    function schedule() {
      if (frame === 0) frame = window.requestAnimationFrame(update);
    }

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.cancelAnimationFrame(frame);
      for (const link of links) link.removeAttribute("aria-current");
    };
  }, []);

  return null;
}
