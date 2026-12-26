import { useEffect } from "react";

/**
 * Takes the permalink beside each heading of a post out of the Tab order.
 * @void/md hides the link from screen readers and draws it only while the
 * pointer is over the heading, so a keyboard would otherwise stop on it once
 * per heading with nothing on screen and nothing read out. A pointer still
 * reaches it. It renders nothing of its own.
 */
export default function HeadingAnchors() {
  useEffect(() => {
    const anchors = [
      ...document.querySelectorAll<HTMLAnchorElement>(
        ".post-body a.header-anchor"
      ),
    ];
    for (const anchor of anchors) anchor.tabIndex = -1;
    return () => {
      for (const anchor of anchors) anchor.removeAttribute("tabindex");
    };
  }, []);

  return null;
}
