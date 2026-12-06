---
name: webapp-security-review
description: Security checks for this portfolio site (Void on Cloudflare Workers, no database, no sign-in, no visitor input): the document headers, the CORS rule on the font files, the /og share-card route, external links and other browser-side code, what `public/` and the build ship, and the dependency and CI supply chain. Each check says which file to open, which request to send, and what test pins the fix. Use when reviewing or changing a middleware, a route, `void.config.ts`, a header, a link, a dependency, a GitHub workflow, or anything placed in `public/`, or when the user asks for a security review of the site.
---

# Web application security review

This site has no account, no stored data and no form, so most of what a web-app review hunts (access control, sessions, CSRF, SQL, uploads) has nothing to attach to here. What remains is what the server tells the browser, the one route that fetches on the server, and what ships to every visitor. Each section below names the file, the request, and the test for one of those.

Where a change adds what this site lacks today, such as a form, a cookie, a binding in `void.config.ts`, or a route that reads the query string, the checks below no longer cover it. Say so in the review and treat that change as the first finding.

## Procedure

1. **List every entrance.** `ls -R src/pages src/routes src/middleware` shows the page, the route handlers and the middleware Void runs. On 2026-12-06 that was `src/pages/index.tsx`, `src/routes/og.ts` and `src/middleware/01.document-headers.ts`. A new file in any of them is a new entrance and gets a section here.
2. **Read what the entrance takes from the request.** Today `/og` reads only `c.req.url`, for its origin, and the page reads nothing from the request.
3. **Send the request against a local server and compare the answer with the check.** Run `mise exec -- pnpm run build`, then `mise exec -- pnpm run preview`, which serves the build in the Worker runtime. The preview consumes `.cloudflare/output/v1`, so build again before each start. Run requests only against this local server; the deployed host `imaim.ai` is the owner's, and a probe against it is theirs to run.
4. **Fix where the section says the decision lives, and pin it with a test**, so the next change to that file fails loudly where it reopens the hole.

## Response headers

`src/middleware/01.document-headers.ts` sets `DOCUMENT_HEADERS` from `src/shared/lib/document-headers.ts` on every response whose `Content-Type` starts with `text/html`, and `document-headers.test.ts` pins it. On 2026-12-06 the preview answered `/` and an unmatched path's 404 with `Content-Security-Policy: frame-ancestors 'none'`, `Cross-Origin-Opener-Policy: same-origin`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff` and `X-Frame-Options: DENY`.

- **Every document carries the five.** `curl -sI <preview URL>/` and `curl -sI <preview URL>/nope`. A document missing one means a response reached the browser as HTML without a `text/html` type, or a middleware ordered before `01.` answered without calling `next()`.
- **The CSP restricts framing and nothing else.** It sets no `script-src`, so React's output escaping is the whole defence against injected script (see Browser-side code). A `script-src` added later has to allow the inline scripts Void and React write into the document, which needs a nonce or hashes rather than `'unsafe-inline'`. Ship a new policy as `Content-Security-Policy-Report-Only` first and read the violations in the browser console before enforcing it.
- **What is absent is absent on purpose.** The doc comment on `DOCUMENT_HEADERS` leaves `Strict-Transport-Security` to the Cloudflare zone, which is right only where the zone sends it; `curl -sI https://imaim.ai/` shows it, and that request is the owner's to run. `Cache-Control` stays Void's because the page shows nobody's own data. `Permissions-Policy` is not sent; the site uses no camera, microphone or location, and audio plays from a user gesture without a permission.
- **Non-HTML answers carry none of the five.** The `/og` PNG, `public/` files and the hashed assets under `/assets/` are not HTML. Where one of them ever holds bytes a visitor supplied, it needs its own `nosniff` and `Content-Security-Policy: default-src 'none'`.

## CORS on the font files

`void.config.ts` sets `routing.headers` to send `Access-Control-Allow-Origin: *` on `/assets/line-seed-jp-*`, because Browser Run draws the share card from a page with no origin of its own and a browser fetches a font only when CORS allows it. On 2026-12-06 the preview answered a font request carrying `Origin: https://evil.example` with `access-control-allow-origin: *`, and answered `/` with no CORS header.

- **The wildcard stays on public, credential-free files.** `*` without `Access-Control-Allow-Credentials` lets any site read the font, which is already public. Wrong is widening the pattern to a path that answers with something one visitor may see and another may not, or adding `Access-Control-Allow-Credentials: true`, which browsers refuse beside `*` and which, beside a reflected origin, lets another site read a visitor's answer.

## The /og route

`src/routes/og.ts` takes the request's origin and hands it to `renderCard` (`src/shared/infrastructure/og-image/render-card.ts`), which fetches the avatar and the LINE Seed JP files from that origin and draws the card through Browser Run. `void.config.ts` caches `/og` for a year (`routing.revalidate`), and a failed draw answers `302` to `/og.png` with `x-revalidate: 0` so the failure is not cached.

- **The fetch target comes from the request's host.** A request whose `Host` names another server would make the Worker fetch from that server and draw a card from what it returns. Locally the preview refuses a foreign `Host` with `403` (observed 2026-12-06), and on Cloudflare a request reaches this Worker only through the routes `void.config.ts` names; what the deployed Worker does with an unexpected host was not verified. A change that lets more hosts reach the Worker, or that builds a fetch URL from anything else in the request, reopens this, and the fix is a fixed origin rather than one read from the request.
- **A failed fetch never becomes a cached card.** `readFile` in `render-card.ts` throws on a non-2xx answer, so `/og` falls back to `/og.png` rather than caching a card drawn from an error page for a year.
- **The route takes no query.** A card drawn from a query value would let anyone put their text on a card served from this domain, and would multiply what the year-long cache holds. Where one is added, it takes an allow list.

## Browser-side code

Everything shipped to the browser can be read and edited by the visitor, so it decides nothing and holds nothing secret.

- **No HTML from strings.** `grep -rn "dangerouslySetInnerHTML\|innerHTML\|outerHTML\|insertAdjacentHTML\|eval(\|new Function" src` returned nothing on 2026-12-06. A hit is a finding unless the string is a literal in the source.
- **External links open without a handle back to this page.** Each `target="_blank"` in `src/features/menu/menu-screen.tsx` carries `rel="noreferrer"`, which also implies `noopener`. `grep -n 'target="_blank"' -r src` and read the `rel` beside each.
- **Link targets are literals.** The `href` values come from `src/features/menu/menu-content.ts`. A target built from the URL, storage or a `postMessage` is a new source to trace to the sink it reaches.
- **No storage, messaging or third-party script.** The page reads no `localStorage`, listens to no `message` event and loads no script from another origin; Vite bundles the fonts, the audio and Three.js. A change that adds one of them is reviewed for what it reads and where that value goes.

## What `public/` and the build ship

Every file in `public/` and in the build output is served to anyone, as AGENTS.md says.

- **Read each file added to `public/`** for a secret, a private address, a note meant for the owner, or the unprocessed SND audio, whose terms forbid redistributing it on its own.
- **No source map reaches the browser.** On 2026-12-06 `pnpm run build` wrote `.map` files only for the Worker bundle (`.cloudflare/output/v1/workers/default/bundle/` and `dist/ssr/`), none under the client `assets/`. Check with `find .cloudflare/output/v1/workers/default/assets -name '*.map'`, which should print nothing.
- **No secret in the bundle.** Void reads local values from `.env` alone. A value referenced as `import.meta.env.*` in code under `src/` ends up in the client bundle, so `grep -rn "import.meta.env" src` and confirm each name is meant to be public.

## Supply chain and CI

- **Versions are held a day before install.** `pnpm-workspace.yaml` sets `minimumReleaseAge: 1440` and lists in `allowBuilds` the packages allowed to run install scripts. A new package that needs a build script is added there by name, never by turning the check off.
- **Dependabot waits the same day.** `.github/dependabot.yml` sets `cooldown.default-days: 1`.
- **Actions are pinned by commit.** Every `uses:` in `.github/workflows/` and `.github/actions/` names a full commit SHA with the tag in a comment. A tag or a branch name in its place is a finding.
- **Dependency health.** `pnpm run doctor --no-score` runs react-doctor's supply-chain scan (Socket.dev) beside its React rules unless `--no-supply-chain` is passed; read what it reports for a newly added package.

## Adding a section

Add one when the site gains an entrance or a kind of data this file does not cover. Open every file a check names before writing it, and write each check as the file to open or the request to send, followed by what a reviewer sees when the code is right and when it is not. Date any observation, so the next reviewer knows how old it is.
