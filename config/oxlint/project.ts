import { defineConfig } from "oxlint";

/**
 * The lint rules for this site: the template's plugin set and its
 * architecture rules, without its Effect and Tailwind rules, which this
 * repository has no code for. Correctness, suspicious patterns and avoidable
 * slow paths fail the check.
 */
export default defineConfig({
  options: { typeAware: true },
  plugins: [
    "typescript",
    "unicorn",
    "oxc",
    "react",
    "vitest",
    "import",
    "jsx-a11y",
    "promise",
  ],
  // The template's architecture rules, copied unchanged from
  // tools/oxlint-plugins/ of imaimai-front-templete so the two stay in step.
  jsPlugins: ["./tools/oxlint-plugins/arch-rules.js"],
  categories: {
    correctness: "error",
    suspicious: "error",
    perf: "error",
  },
  rules: {
    // .claude/hooks/guidance/react.md leans on these two to keep effects honest.
    "react/rules-of-hooks": "error",
    "react/exhaustive-deps": "error",
    "react/react-in-jsx-scope": "off",
    "react/button-has-type": "error",
    "typescript/no-explicit-any": "error",
    "typescript/no-floating-promises": "error",
    "prefer-const": "error",
    "no-var": "error",
    eqeqeq: "error",
    // A test names its subject by the function itself, as `describe(fn)`.
    "vitest/valid-title": ["error", { allowArguments: true }],
    // A stylesheet is imported for its effect, and a `.d.ts` augmenting a
    // module imports that module to make itself a module.
    "import/no-unassigned-import": ["error", { allow: ["**/*.css", "react"] }],
    // An effect returns its cleanup only on the path that set something up,
    // and returns nothing on the paths that bail out early.
    "typescript/consistent-return": "off",
    // The `then` chains here are fire-and-forget, each ending in a `catch`;
    // nothing reads what their last callback returns.
    "promise/always-return": "off",
    // Where a file sits decides what it may import: AGENTS.md (Architecture).
    "arch-rules/layer-boundaries": "error",
    "arch-rules/feature-boundaries": "error",
    "arch-rules/route-imports-its-component": "error",
    "arch-rules/no-route-root-imports": "error",
    "arch-rules/shared-imports-no-domain": "error",
    "arch-rules/component-file-naming": "error",
    "arch-rules/no-app-module-mock": "error",
  },
  overrides: [
    {
      // Void hydrates only the islands an island page imports itself, by the
      // specifier as written, so a page that draws islands composes them in
      // its own file rather than re-exporting a feature's component.
      files: ["src/pages/**/*.island.tsx"],
      rules: {
        "arch-rules/route-imports-its-component": "off",
        "arch-rules/component-file-naming": "off",
      },
    },
    {
      // The plugins' tests hand a rule's `create` around as a plain function,
      // which is how oxlint calls it.
      files: ["tools/oxlint-plugins/**"],
      rules: { "typescript/unbound-method": "off" },
    },
  ],
  ignorePatterns: [
    ".void/**",
    ".cloudflare/**",
    ".next/**",
    "dist/**",
    "next-env.d.ts",
    ".claude/worktrees/**",
  ],
});
