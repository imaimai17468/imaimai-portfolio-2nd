---
name: page-audit
description: Measure every page with Lighthouse (accessibility, SEO, best practices) and a Core Web Vitals trace (LCP, CLS, INP), record the results in docs/lighthouse/, then fix what they find. Use when the user asks for an accessibility, a11y, SEO, Lighthouse, performance, page-speed, or Core Web Vitals audit.
argument-hint: "[page-path (optional)]"
arguments: path
---

# Page audit

Both measurements target a production build, because a dev-server number is not the one
visitors get. `pnpm run preview` serves that build locally in the same Worker runtime
`void deploy` publishes to.

## 1. Serve a production build

Run `mise exec -- pnpm run build`, then start `mise exec -- pnpm run preview` in an Orca
terminal (`orca terminal create`) where Orca is running, and note the URL it prints. Where the
preview cannot start, ask the user for the deployed URL (`https://imaim.ai/`), and until they
answer measure `pnpm run dev` instead, which settles accessibility, SEO and CLS because those
read the rendered DOM rather than the bundle. Name that environment at the top of the report
and keep its LCP and INP out of `## Best so far`. If the port is occupied, kill the holder
(`lsof -ti:<port> | xargs kill`) rather than moving to another port.

## 2. Confirm the page works

Navigate to the top page, screenshot it, and read the console. Stop on an error screen or a
4xx/5xx. Wait until the 3D menu has replaced the 2D icons (`.menu` carries
`data-scene="ready"`), or until the 2D menu stays because the renderer could not start, and say
which one the audit measured. Do not measure a page you have not seen render.

## 3. Pick the targets

With `$path`, audit that page alone. Otherwise audit every page under `src/pages/`, which today
is `/` (`src/pages/index.tsx`), `/blog` and each post under `/blog/`. `src/routes/og.ts` serves the share image, not a page, so it is
left out.

## 4. Measure each page

1. `mcp__plugin_chrome-devtools-mcp_chrome-devtools__navigate_page`
2. `mcp__plugin_chrome-devtools-mcp_chrome-devtools__lighthouse_audit` with `mode: "navigation"`, once per
   `device: "desktop"` and `device: "mobile"`, collecting the accessibility, SEO and
   best-practices scores with their violations
3. `mcp__plugin_chrome-devtools-mcp_chrome-devtools__performance_start_trace` with `reload: true`, `autoStop: true`,
   then `mcp__plugin_chrome-devtools-mcp_chrome-devtools__performance_analyze_insight` on every insight that reported
   findings (`LCPBreakdown`, `DocumentLatency`, `CLSCulprits`, `RenderBlocking`,
   `SlowCSS`), collecting LCP, CLS and INP. The trace carries no interaction unless you
   add one, so a run without one has no INP and its cell says `—`. To measure INP, tap a sub
   item during the trace, which opens its content.

Where the MCP server answers that its browser profile is already running, another session
holds it. Where the `chrome-devtools` CLI is installed, run the same tools through it after
`chrome-devtools start --isolated=true`. Start that CLI's trace with
`--reload false --autoStop false`, reload with `navigate_page <id> --type reload`, then run
`performance_stop_trace`, because a CLI trace started with `--reload true` has recorded
`about:blank` instead of the page. Where it is not installed, the Lighthouse CLI covers step 2
as `docs/lighthouse/2026-11-08.md` did, and the report says which tool measured.

## 5. Write the report

`docs/lighthouse/YYYY-MM-DD.md`, opening with the commit it measured
(`git log --oneline -1`):

```markdown
# Page audit: YYYY-MM-DD
Commit: `{short hash}` {subject}

| Page | Device | A11y | SEO | Best practices | LCP (ms) | CLS | INP (ms) |
|---|---|---|---|---|---|---|---|

## {page}
- **{category} · {rule-id}**: {what, and how many elements} · impact {level} · fix {the change}
- **LCP**: element {…}, TTFB {ms}, resource load {ms}, render delay {ms}
- **CLS**: {element} in {region} shifted {score} {before LCP | after LCP}, cause {…}
- **Render-blocking**: {resource} blocked {ms}

## Changes
- {page} · {device} · {metric}: {regression | new best | reset | misses target | beats target}, {best} → {this audit}, {what changed on the page, for a reset}

## Best so far
| Page | Device | A11y | SEO | Best practices |
|---|---|---|---|---|

| Page | LCP (ms) | CLS |
|---|---|---|
```

`{region}` is the landmark element that contains the shifted element (`main`, `nav`), or the
nearest heading where no landmark does. The LCP and CLS best values have no device column
because step 4 takes them from one trace per page.

A page with nothing to report says so in one line. Ratings (web.dev): LCP good < 2500, poor
> 4000; CLS good < 0.1, poor > 0.25; INP good < 200, poor > 500.

## 6. Compare with the best so far

`## Best so far` holds the value each later audit is compared with, so a win stays protected
after the audit that made it. Copy both tables from the newest earlier file in
`docs/lighthouse/` and compare this audit's numbers with them. A page or device the tables
have no row for takes this audit's numbers as its row. `docs/lighthouse/2026-11-08.md`
measured the previous static site and has no such tables, so the first audit after it seeds
them. The margins are a score 5 points, LCP 500ms, and CLS 0.05:

- A regression is a value worse than its best by the margin or more.
- A new best is a value better than its best by the margin or more. Gains smaller than the
  margin still count once they add up past it, because each audit compares with the stored
  best rather than with the previous report.
- A value inside the margin in either direction is treated as run-to-run noise, and the
  cell stays as it is.

Lighthouse and the trace both vary between runs, so where a value crosses the margin, measure
that page again. A regression or a new best stands only where both runs cross the same
margin in the same direction; otherwise the cell stays and nothing goes under `## Changes`.
A new best records the worse of the two runs, because one lucky run would otherwise set a
best that a typical run misses by more than the margin. The page's row in the main table
takes the same run.

Where the page itself changed, such as new content above the fold, replace the cell with the
worse of two runs of this audit and say under `## Changes` what changed on the page. No
other case writes a value worse than the cell.

## 7. Hold each page to the targets

Step 6 protects what an earlier audit reached. These targets are what every page is held to
on top of that, so a page that has never been better than them is still a finding. web.dev
(https://web.dev/articles/vitals, read 2026-10-15) calls a page good at LCP within 2.5 s, INP
of 200 ms or less and CLS of 0.1 or less, each at the 75th percentile of page loads. Set a
target below those numbers only where a measurement in `docs/lighthouse/` of the current
site already sits under it. The first production-build audit confirms a row marked
provisional or replaces it.

| Metric | Target | Why this number |
|---|---|---|
| Accessibility | 100 | The previous site measured 100 on every run, and the menu keeps its DOM buttons and labels under the 3D scene |
| SEO | 100 | The previous site measured 100 on every run |
| Best practices | 100 | The previous site measured 100 on every run |
| LCP | ≤ 2500 ms (provisional) | web.dev's good threshold, kept until an audit of this site measures one |
| CLS | ≤ 0.1 (provisional) | web.dev's good threshold; the server render draws the scene's element at its final size, so a lower target is likely once measured |
| INP | ≤ 200 ms | web.dev's good threshold, measured only on a run that taps a sub item |
| Scripts the first paint needs | ≤ 150 kB gzip | `pages-client`, `pages`, `preload-helper`, `tokens` and `layout` totalled about 109 kB gzip in the 2026-12-06 build |
| Scene chunk | ≤ 260 kB gzip (provisional) | The Three.js chunk `scene-*.js` measured 255 kB gzip in the 2026-12-06 build; it loads after the first paint through `import("./scene/scene")`, so Vite's 500 kB chunk warning on it is expected |

Read the two chunk rows from the sizes `pnpm run build` prints for
`.cloudflare/output/v1/workers/default/assets/assets/`, and the rest from step 4's runs
against the production build. A dev-server run settles only accessibility, SEO and CLS.

A page that misses a target is a finding for step 8 whether or not step 6 called it a
regression. Fix it in this audit where the fix is in reach, and otherwise write it under
`## Changes` as `misses target: {metric} {value} against {target}, {cause}`, so the next audit
still sees it. A value that beats its target by more than step 6's margin goes under
`## Changes` as `beats target: {metric} {value} against {target}`, which is what the next
tightening of this table is set from; the audit that measures it leaves the table itself
alone.

## 8. Fix, then re-measure

In priority order: render-blocking resources (inline or preload what the first paint
needs), LCP (preload the element, cut server response time), CLS (explicit dimensions,
nothing inserted above the fold), long tasks and INP (split the tasks, `startTransition` for
non-urgent updates). Fix a shift recorded after LCP ahead of one before it of the same size,
because the later one moves content the visitor is already reading. Rebuild and restart
whichever server step 1 settled on before re-measuring, add the after-fix numbers to the same
report, and update `## Best so far` from them as step 6 says, so the fix becomes the value the
next audit is held to, with step 7's targets as the floor under it.
