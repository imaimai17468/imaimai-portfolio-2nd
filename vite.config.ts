import { voidReact } from "@void/react/plugin";
import { defineConfig } from "vite-plus";
import { voidPlugin } from "void";
import lint from "./config/oxlint/project.ts";

export default defineConfig({
  lint,
  fmt: {
    tabWidth: 2,
    useTabs: false,
    semi: true,
    singleQuote: false,
    trailingComma: "es5",
    printWidth: 80,
    sortImports: { newlinesBetween: false },
    ignorePatterns: [
      "node_modules",
      ".next",
      "dist",
      ".void",
      ".cloudflare",
      "pnpm-lock.yaml",
      // `void deploy` writes this one and rewrites it on the next deploy.
      "void.lock.json",
      "*.md",
      // Serena, the code-navigation tool, writes its own settings here.
      ".serena",
    ],
  },
  plugins: [voidPlugin(), voidReact({ react: { compiler: true } })],
});
