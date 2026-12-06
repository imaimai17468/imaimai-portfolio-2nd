# Project Instructions

This repository is the portfolio site, a React app built with [Void](https://void.cloud), the Vite-based framework and deploy CLI for Cloudflare Workers. Pages are files under `pages/` that render on the server first and hydrate in the browser, shared code lives in `src/`, and files in `public/` are served as they are. `vite.config.ts` loads `voidPlugin()` and `voidReact()`, and `void.config.ts` holds the Void settings. Void's APIs postdate your training data, so before working with Void read the relevant Markdown docs in `node_modules/void/docs/`, starting with `guide/pages-routing/overview.md` for pages and `reference/cli.md` for commands.

`mise.toml` pins Node and pnpm. Void needs Node 24.22+ or 26.12+, so run commands through `mise exec --` where the shell's Node is older. Install with `pnpm install`, which runs `void prepare` to generate `.void/`.

## Site Constraints

- **The top page is a menu prototype.** `pages/_components/MenuScreen.tsx` draws a vertical main menu whose selection band stays fixed while the list scrolls, and a horizontal row of sub items to its right; tapping a sub item opens its content in place: its icon and label spring to the heading while everything else leaves away from it, farthest first, and the band opens to fill the screen, with the timing in `pages/_components/menu.css`. The menu text lives in `pages/_components/menu-content.ts`, partly carried over from the previous site and partly placeholder. `public/frog.svg` is the frog drawn one row above the first menu item, and `public/avatar.png`, `public/icon.png` and `public/og.png` are the profile image, the favicon and the 1200×630 share image, all carried over from the previous site.
- **The share card is drawn per request and cached until the next deploy.** `routes/og.ts` renders `src/lib/og-image/og-card.ts` to a 1200×630 PNG with `void/image`, which in production uses the account's Cloudflare Browser Run allowance (Workers Free: 10 minutes of browser time a day and one request every 10 seconds, checked 2026-12-06), and `routing.revalidate` in `void.config.ts` keeps each card in the ISR cache until the next deploy. The card loads only the LINE Seed JP subset files its text needs, and pins the light scheme because Browser Run and a local Chromium prefer different ones. Where rendering fails, the route redirects to `public/og.png` without caching the redirect. A blog post's card goes at `routes/og/[slug].ts`, which the same revalidate pattern already covers.
- **Type is LINE Seed JP in Bold (700) and ExtraBold (800), and M PLUS 3 on the blog.** `src/styles.css`, which `pages/layout.tsx` loads on every page, imports the two weights from `@fontsource/line-seed-jp` and sets `--font-sans`, `--font-weight-body` (700) and `--font-weight-heading` (800). Vite copies the font files into the build, so they are served from this site. Adding another weight or family is a design change the owner decides. The blog (`pages/blog/`) reads in M PLUS 3 at 400 and 500, which the owner chose on 2026-12-06 for long text: `scripts/subset-mplus3.py` cut it from the variable font in github.com/coz-m/MPLUS_FONTS (SIL Open Font License 1.1, in `src/fonts/mplus3/OFL.txt` and `public/licenses.txt`) into the per-range files and the stylesheet in `src/fonts/mplus3/`, and `--font-blog` and the `--font-weight-blog-*` tokens in `src/styles.css` name it.
- **UI sounds are the SND piano kit (SND02).** `src/lib/piano/player.ts` exports `piano`, whose `play(sound, volume)` plays one sound from the kit's audio sprite and returns a handle with `stop()`. The audio and its sprite map come from the `snd-lib` package and are bundled, rather than loaded from the jsDelivr URL `snd-lib` uses itself. Call `play` from a user gesture, because a browser keeps an AudioContext created outside one suspended. The SND terms allow free use and forbid redistributing the unprocessed audio on its own, so the audio stays in `node_modules` and the build output and never goes into `public/`.
- **The BGM is one loop generated for this site.** `public/bgm.m4a` is a 59.8-second AAC loop made with Stable Audio 3 (the local audio-studio tool), and `src/lib/bgm/player.ts` exports `bgm`, which fades it in and loops it. The sound switch in the menu starts off and turns the BGM and the UI sounds on and off together, so nothing plays until the visitor turns it on, because a browser blocks audio before a user gesture.
- **The menu is drawn as 3D objects on a tabletop.** `pages/_components/scene/` renders it with Three.js `WebGPURenderer` (WebGL 2 where WebGPU is missing): one object per menu item from `public/models/<main id>.glb` and `<main id>--<sub id>.glb`, each standing on the table where its 2D icon sits on the DOM menu, which CSS lays on the table (`.menu-board`); the buttons, labels, focus and transitions stay as they are, and only the row titles are hidden. The 2D icons stay in the layout, hidden once the scene is ready, and the 2D menu stays untouched where the renderer cannot start. The objects are modelled in Blender, take their colours from the `--piece-*` and `--table*` tokens in `src/styles.css` through their material names, and are exported with meshopt compression. `docs/superpowers/specs/2026-11-17-3d-tabletop-menu-design.md` holds the design. Code that needs `window`, a WebGL or WebGPU context or `requestAnimationFrame` runs only in the browser, as `.claude/hooks/guidance/react.md` (Browser-only Code) says, because the server render runs in a Worker that has none of them. Cloudflare allows 25 MiB per static asset file and 64 MiB of uncompressed Worker bundle (checked 2026-11-18).
- **Blog posts are Markdown files under `pages/blog/`.** `@void/md` renders each `pages/blog/<slug>.md` at `/blog/<slug>` and prerenders it at deploy, and `src/lib/blog/posts.ts` lists a page as a post only when its frontmatter has a `title` and a `date` (YYYY-MM-DD); `description` and `tags` are optional. `pages/blog/layout.tsx` draws the post's header from that frontmatter, so a post's body starts below its title rather than repeating it as a `#` heading. `middleware/02.blog-head.ts` gives a post its own share tags, pointing at `routes/og/[slug].ts`, and names `https://imaim.ai` in them because a prerendered page keeps a relative URL as written. `pages/blog/sample.dev.md` is a sample that the `.dev` suffix keeps out of the production build.
- **Tests run with `pnpm test`** (Vitest through Vite+); test files import from `vite-plus/test`.
- **Deploys go to the owner's Cloudflare account.** `void deploy` builds, provisions and publishes, so an agent runs it only after the owner says to deploy in that conversation, in an Orca terminal (`orca terminal create`) where the owner can see it, and leaves the Cloudflare sign-in it may ask for to the owner. It runs as `mise exec -- pnpm exec void deploy`, and the deploy can rewrite `void.lock.json`, which is committed afterwards. The previous site was served by Vercel from the repository root, and that project no longer has a page to serve once this layout is on `main`.
- **Cloudflare operations no `void` command covers go through `cf`.** `cf` is Cloudflare's CLI, which `package.json` pins at the version Void depends on, and it replaces wrangler, the dashboard and a hand-built API request. `pnpm exec cf cli search "<task>"`, `pnpm exec cf docs search "<question>"` and `--help` read nothing from the account, so an agent runs them, keeping each query free of names, domains, IDs and other identifying values, as `cf` itself asks. Every other `cf` command reaches the account and waits for the owner.
- **Everything in `public/` and in the built output is public.** Never commit a secret, a private address, or a note meant only for the owner. Void reads local values from `.env` alone and refuses to start while `.env.local` exists.

## Knowledge Currency

Your training data goes stale. Before stating a specific version, flag, configuration key, or how an external tool behaves (Void and Cloudflare included), check the current official documentation or `node_modules/void/docs/`, and say "not verified" where you could not.

## Verification

The Stop gate (`.claude/hooks/stop-gate/stop-gate.sh`) runs `pnpm exec tsc --noEmit`, `pnpm run lint` and `pnpm run format` where the turn left a code, stylesheet or JSON file changed, and blocks the turn once on a failure. Before reporting a change done:

- Run `pnpm run check` (lint, the format check, the type check and the tests) and confirm it passes.
- Run `pnpm run build` and confirm it finishes without an error.
- Run `pnpm run doctor --no-score` after changing React code, and confirm it reports nothing beyond the known `no-giant-component` warning on `pages/_components/MenuScreen.tsx`.
- Run `pnpm run dev`, open the URL it prints, and look at the page in a browser at desktop and at phone width.
- Report any step you could not run as "not run", never as "passed".

`.claude/hooks/session-start-env-check/session-start-env-check.sh` names at session start each tool a hook or a check needs and the session lacks. A check that could not run because of it is "not run".

## Rules

Rules live in `.claude/hooks/guidance/`, and nothing loads them at launch: `.claude/hooks/scoped-guidance/scoped-guidance.sh` tells a session to Read one when it touches what the rule's frontmatter `paths`, `commands` or `events` name, once per session and again after compaction, so a new rule needs only its frontmatter. Two scopes hide a rule from a session that needs it, so open these yourself: `design.md` (stylesheets and components under `pages/` and `src/`) when deciding a UI question before opening such a file, and `prose.md` (`.md` files and the commands that publish text) when drafting a code comment or a reply.

- `prose.md`: how a sentence is built and what a document carries, in comments, docs, commit messages, PR bodies and replies.
- `replies.md`: the shape of a reply to the user, brought in by every prompt. `.claude/hooks/reply-open-gate/reply-open-gate.sh` enforces its opening line.
- `react.md`: effects, hooks, component props and splitting, module placement under `pages/` and `src/`, and browser-only code.
- `functions.md`: the shape a function takes so each branch can be reached, what a comment may say, and how a file is formatted.
- `design.md`: the design system.
- `commits.md`: how work is split into commits and how a commit message and a pull request are written, brought in by `git add`. Read it before splitting work, because the split is decided before the first `git add`.
- `bash-guards.md`: the Bash commands refused by their text, and what to run in their place.

The `react-doctor`, `webapp-security-review`, `page-audit`, `launch-checklist` and `empirical-prompt-tuning` skills in `.claude/skills/` hold the React diagnostics, the security checks for this site, the Lighthouse audit, the pre-launch checklist, and the way to test an agent-facing instruction.

The `motion-craft` skill holds the duration, easing and reduced-motion defaults. Use it for any animation or transition. `.claude/skills/` also holds Emil Kowalski's design and animation skills (`animate`, `choreograph`, `gestures`, `review-animations` and others), copied from github.com/emilkowalski/skills under the MIT license in `.claude/skills/LICENSE.emilkowalski-skills`. Where one of them disagrees with `motion-craft` on a value this repository already settled, `motion-craft` wins.

## Commits

Do not commit without explicit user confirmation. How work is split into commits and how a message is written is `.claude/hooks/guidance/commits.md`.

## Agents

Write all agent-facing docs (`.claude/`, AGENTS.md, CLAUDE.md) in English.
