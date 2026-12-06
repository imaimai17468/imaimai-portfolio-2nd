import { voidMarkdown } from "@void/md/plugin";
import { voidReact } from "@void/react/plugin";
import { defineConfig } from "vite-plus";
import { voidPlugin } from "void";
import lint from "./config/oxlint/project.ts";

export default defineConfig({
  lint,
  resolve: {
    tsconfigPaths: true,
  },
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
      ".claude/worktrees",
    ],
  },
  // Check-only: a fix applied at commit time would make the committed bytes
  // differ from the diff that was reviewed. Each tool skips a path its own
  // ignore patterns name, and the flag keeps a commit whose staged paths are
  // all ignored from failing on an empty file list.
  staged: {
    "*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}":
      "vp lint --no-error-on-unmatched-pattern",
    "*.{js,mjs,cjs,ts,mts,cts,jsx,tsx,json,jsonc,yml,yaml,toml,css}":
      "vp fmt --check --no-error-on-unmatched-pattern",
  },
  test: {
    // An agent's worktree under .claude/worktrees holds a whole copy of the
    // repository, tests included, which this checkout must not run.
    exclude: ["**/node_modules/**", ".claude/worktrees/**"],
  },
  plugins: [
    voidPlugin(),
    voidReact({ react: { compiler: true } }),
    // After the React adapter, as @void/md asks.
    voidMarkdown({ copyLabel: "コードをコピー" }),
  ],
});
