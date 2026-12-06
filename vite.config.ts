import { defineConfig } from "vite-plus";
import { voidPlugin } from "void";
import { voidReact } from "@void/react/plugin";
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
    ignorePatterns: ["node_modules", ".next", "dist", ".void", ".cloudflare", "pnpm-lock.yaml", "*.md"],
  },
  plugins: [
    voidPlugin(),
    voidReact({ react: { compiler: true } }),
  ],
});
