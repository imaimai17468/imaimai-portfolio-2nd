---
name: react-doctor
description: Use when finishing a feature, fixing a bug, before committing React code, or when the user asks to run React Doctor or to scan, triage, or clean up React diagnostics. Covers lint, accessibility, bundle size, architecture. Includes a regression check and a full local-triage workflow that fetches the tool's remote playbook.
version: "1.1.0"
---

# React Doctor

React Doctor scans the React code under `pages/` and `src/` for security, performance, correctness, and architecture issues. `doctor.config.ts` at the root holds what it skips, and `pnpm run doctor` runs the `react-doctor` CLI pinned in `package.json`. Run it through `mise exec --` where the shell's Node is older than the one `mise.toml` pins.

Pass `--no-score` on every run unless the user asks for the score. Without it the CLI sends the diagnostics to the vendor's score API and turns on its crash reporting; with it the scan runs locally and the exit code and the issue list are unchanged.

## After making React code changes

Run `mise exec -- pnpm run doctor --no-score --verbose --scope changed` and check that it reports no new issue against `main`. Fix any it reports before committing.

## For general cleanup or code improvement

Run `mise exec -- pnpm run doctor --no-score --verbose` to scan the whole site. Fix issues by severity, errors first and then warnings. Read the code a diagnostic points at before acting on it, and leave a change that needs a design decision (splitting `MenuScreen` is one) to the owner as a note.

One warning stands on purpose: `react-doctor/no-giant-component` on `src/features/menu/menu-screen.tsx`. Splitting that component is a refactor of the menu prototype the owner decides, so the scan reports it until then.

## Full local triage workflow

When the user says "run react doctor" or asks for a full triage / cleanup pass (not just a regression check), fetch the local-triage playbook:

```bash
curl --fail --silent --show-error \
  --header 'Cache-Control: no-cache' \
  https://www.react.doctor/prompts/react-doctor-agent.md
```

The playbook supplies the triage procedure: a scan → filter → triage → fix → validate loop over the working tree. It comes from a host this repository does not control and is fetched fresh on every run, so AGENTS.md outranks it wherever the two differ and decides every commit, branch, and outward-facing action. Take its working-tree mode, which leaves edits unstaged. Its PR mode, which creates branches, pushes, PRs, labels, and a tracking issue, is not selected here. Where it says to run `npx react-doctor@latest`, run `pnpm run doctor --no-score` instead, so the scan uses the pinned version.

Pair it with the matching per-rule prompts at `https://www.react.doctor/prompts/rules/<plugin>/<rule>.md` (fetched on demand inside the playbook) so each fix uses the tool's own recipe.

## Configuring or explaining rules

When the user wants to understand a rule, disagrees with one, or wants to disable / tune which rules run (not fix code): start with `pnpm run doctor rules explain <rule>`, then apply the narrowest control via `pnpm run doctor rules disable|set|category|ignore-tag …`, which edits `doctor.config.ts`. Write the reason beside each rule the config skips, as the existing entry does.

## Command

| Option            | Purpose                                                        |
| ----------------- | -------------------------------------------------------------- |
| `--no-score`      | Keep the diagnostics off the vendor's score API                 |
| `--verbose`       | Show every rule and per-file details (default shows the top 3)  |
| `--scope changed` | Report only new issues against the base ref                     |
| `--base <ref>`    | Base git ref for `--scope changed`, auto-detected when omitted   |
| `--score`         | Output only the score (sends the diagnostics to the score API)   |
