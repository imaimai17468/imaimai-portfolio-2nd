import { defineConfig } from "react-doctor/api";

export default defineConfig({
  ignore: {
    files: [".void/**", ".cloudflare/**", "dist/**"],
    // A port of the jsx-a11y rule that `pnpm run lint` already runs, where the
    // one deliberate exception (MenuScreen's stage closing on a click, with
    // Escape as the keyboard path) carries its reason in a disable comment.
    rules: ["react-doctor/no-noninteractive-element-interactions"],
  },
});
