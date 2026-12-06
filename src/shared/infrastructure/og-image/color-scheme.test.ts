import { readFileSync } from "node:fs";
import { describe, expect, it } from "vite-plus/test";
import { pinColorScheme } from "./color-scheme";

// The test runner hands any CSS import over empty, so this reads the file.
const siteStyles = readFileSync(
  new URL("../../../styles.css", import.meta.url),
  "utf8"
);

const CSS =
  ":root{--table:#fff}@media (prefers-color-scheme: dark) {\n  :root {\n    /* lamp */\n    --table: #000;\n  }\n}body{margin:0}";

describe(pinColorScheme, () => {
  it("should drop the dark block for the light scheme", () => {
    expect(pinColorScheme(CSS, "light")).toBe(
      ":root{--table:#fff}body{margin:0}"
    );
  });

  it("should apply the dark block unconditionally for the dark scheme", () => {
    expect(pinColorScheme(CSS, "dark")).toBe(
      ":root{--table:#fff}:root {\n    /* lamp */\n    --table: #000;\n  }body{margin:0}"
    );
  });

  it("should answer undefined when the stylesheet has no dark block", () => {
    expect(pinColorScheme(":root{--table:#fff}", "light")).toBeUndefined();
  });

  it("should find the dark block in the site's own stylesheet", () => {
    expect(pinColorScheme(siteStyles, "light")).not.toContain(
      "prefers-color-scheme"
    );
  });
});
