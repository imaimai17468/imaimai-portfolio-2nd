import { useEffect } from "react";
import { afterViewTransition } from "@/shared/lib/view-transition-settled";
import { type DiagramColors, mermaidThemeVariables } from "./mermaid-theme";

const TOKENS: Record<keyof DiagramColors, string> = {
  background: "--background",
  border: "--border",
  foreground: "--foreground",
  muted: "--muted-foreground",
  surface: "--surface",
};

// The tokens are declared as color-mix() and the like, and a canvas hands
// such a colour back as oklab(), which Mermaid cannot read either. Painting
// it onto one pixel and reading that pixel back gives plain RGB.
function readColors(element: HTMLElement): DiagramColors {
  const style = getComputedStyle(element);
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const read = (token: string): string => {
    const value = style.getPropertyValue(token).trim();
    if (!context) return value;
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = value;
    context.fillRect(0, 0, 1, 1);
    const [red = 0, green = 0, blue = 0] = context.getImageData(
      0,
      0,
      1,
      1
    ).data;
    return `rgb(${red}, ${green}, ${blue})`;
  };
  return {
    background: read(TOKENS.background),
    border: read(TOKENS.border),
    foreground: read(TOKENS.foreground),
    muted: read(TOKENS.muted),
    surface: read(TOKENS.surface),
  };
}

// Mermaid runs only in the browser. Behind this constant the server build
// drops the import, so the Worker does not carry Mermaid and the libraries it
// pulls in.
const loadMermaid = import.meta.env.SSR
  ? undefined
  : async () => (await import("mermaid")).default;

interface Diagram {
  readonly block: HTMLElement;
  readonly code: string;
  readonly figure: HTMLElement;
}

/**
 * Draws a post's ```mermaid blocks. @void/md renders each as a code block
 * (`.language-mermaid`), which stays on the page as the diagram's text until
 * this island, hydrating once the browser is idle, loads Mermaid and draws
 * the diagram after it. A post without a diagram loads nothing. The diagrams
 * draw again when the colour scheme changes, so they keep the page's tokens.
 * It renders nothing of its own.
 */
export default function MermaidBlocks() {
  useEffect(() => {
    const blocks = [
      ...document.querySelectorAll<HTMLElement>(".post-body .language-mermaid"),
    ];
    if (blocks.length === 0) return;
    let isCurrent = true;
    const diagrams: Diagram[] = blocks.map((block) => {
      const figure = document.createElement("figure");
      figure.className = "mermaid";
      block.parentNode?.insertBefore(figure, block.nextSibling);
      return {
        block,
        code: block.querySelector("code")?.textContent ?? "",
        figure,
      };
    });
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");

    async function draw() {
      if (!loadMermaid) return;
      await afterViewTransition();
      const mermaid = await loadMermaid();
      const host = diagrams[0]?.figure;
      if (!host) return;
      mermaid.initialize({
        // The classic look draws flat boxes; the default casts a shadow under
        // each node, which this site keeps for dragging alone.
        look: "classic",
        // Mermaid 12 lays diagrams out with ELK by default, which costs a
        // 1.5MB download; dagre, the classic layout, draws these as well.
        layout: "dagre",
        securityLevel: "strict",
        startOnLoad: false,
        theme: "base",
        // A chart takes the column's width rather than Mermaid's 700 × 500.
        xyChart: { height: 320, width: 640 },
        themeVariables: mermaidThemeVariables(
          readColors(host),
          getComputedStyle(host).fontFamily
        ),
      });
      // Mermaid draws one diagram at a time: two renders at once share its
      // scratch element, so the diagrams wait for each other.
      /* oxlint-disable no-await-in-loop */
      for (const [index, diagram] of diagrams.entries()) {
        // A diagram that fails keeps its text on screen and the rest still draw.
        try {
          // react-doctor-disable-next-line react-doctor/async-await-in-loop
          const { svg } = await mermaid.render(
            `mermaid-${index}`,
            diagram.code
          );
          if (!isCurrent) return;
          diagram.figure.innerHTML = svg;
          diagram.block.hidden = true;
        } catch (error) {
          console.error("mermaid: a diagram could not be drawn", error);
        }
      }
      /* oxlint-enable no-await-in-loop */
    }
    function redraw() {
      draw().catch((error: unknown) => {
        console.error("mermaid: the diagrams could not be drawn", error);
      });
    }
    redraw();
    scheme.addEventListener("change", redraw);
    return () => {
      isCurrent = false;
      scheme.removeEventListener("change", redraw);
      for (const diagram of diagrams) {
        diagram.figure.remove();
        diagram.block.hidden = false;
      }
    };
  }, []);

  return null;
}
