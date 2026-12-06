import { useEffect } from "react";
import { afterViewTransition } from "@/shared/lib/view-transition-settled";

// KaTeX runs only in the browser, and its stylesheet and fonts load with it.
// Behind this constant the server build drops both imports.
const loadKatex = import.meta.env.SSR
  ? undefined
  : async () => {
      const [katex] = await Promise.all([
        import("katex"),
        import("katex/dist/katex.min.css"),
      ]);
      return katex.default;
    };

/**
 * Draws a post's ```math blocks as display formulas. @void/md renders each as
 * a code block (`.language-math`) holding TeX, which stays on the page until
 * this island, hydrating once the browser is idle, loads KaTeX and draws the
 * formula after it. A post without a formula loads nothing, and a formula
 * KaTeX cannot read keeps its TeX on screen. It renders nothing of its own.
 */
export default function MathBlocks() {
  useEffect(() => {
    const blocks = [
      ...document.querySelectorAll<HTMLElement>(".post-body .language-math"),
    ];
    if (blocks.length === 0) return;
    let isCurrent = true;
    const figures = blocks.map((block) => {
      const figure = document.createElement("div");
      figure.className = "math";
      block.parentNode?.insertBefore(figure, block.nextSibling);
      return figure;
    });

    async function draw() {
      if (!loadKatex) return;
      await afterViewTransition();
      const katex = await loadKatex();
      if (!isCurrent) return;
      for (const [index, block] of blocks.entries()) {
        const figure = figures[index];
        if (!figure) continue;
        try {
          katex.render(block.querySelector("code")?.textContent ?? "", figure, {
            displayMode: true,
            throwOnError: true,
          });
          block.hidden = true;
        } catch (error) {
          console.error("katex: a formula could not be drawn", error);
        }
      }
    }
    draw().catch((error: unknown) => {
      console.error("katex: the formulas could not be drawn", error);
    });
    return () => {
      isCurrent = false;
      for (const [index, block] of blocks.entries()) {
        figures[index]?.remove();
        block.hidden = false;
      }
    };
  }, []);

  return null;
}
