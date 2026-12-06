#!/usr/bin/env bash
# SessionStart hook: name each tool the hooks and checks of this repository
# need and the session lacks, so a gate that skips a missing dependency is
# reported at the start rather than read as a pass.

set -uo pipefail

INPUT="$(cat 2>/dev/null || true)"

ROOT="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/../../.." && pwd)}"
# CLAUDE_PROJECT_DIR is where the session started, and the input's `cwd` is the
# checkout the session works in; in a worktree session those differ, so the
# checks on the checkout itself read `cwd` first.
TREE="$ROOT"
if command -v jq >/dev/null 2>&1 && [ -n "$INPUT" ]; then
  CWD="$(printf '%s' "$INPUT" | jq -r '.cwd // empty' 2>/dev/null)"
  [ -n "$CWD" ] && [ -d "$CWD" ] && TREE="$CWD"
fi

GATE=()
SETUP=()

command -v jq >/dev/null 2>&1 || GATE+=("jq (every hook reads its payload with jq: the Bash guard lets every command through, the Stop gates cannot block, and scoped guidance points at no rule; the permissions.deny rules in .claude/settings.json still apply)")
# The Bash guard and scoped guidance run their .ts files with the node on
# PATH, which has to strip TypeScript types by itself.
node -e 'process.exit(process.features.typescript ? 0 : 1)' >/dev/null 2>&1 || GATE+=("node that runs .ts files directly, 22.18 or later (the Bash guard and scoped guidance cannot start; fix: mise install, which reads mise.toml)")
command -v mise >/dev/null 2>&1 || GATE+=("mise (the Stop gate falls back to the pnpm on PATH, and the Node and pnpm versions mise.toml pins are not guaranteed)")
if command -v mise >/dev/null 2>&1; then
  ( cd "$TREE" && mise exec -- pnpm --version ) >/dev/null 2>&1 || GATE+=("pnpm through mise (the Stop gate cannot run its checks; fix: mise install)")
else
  command -v pnpm >/dev/null 2>&1 || GATE+=("pnpm (the Stop gate cannot run its checks)")
fi

# core.hooksPath is shared by every worktree, and a relative value resolves
# against each one's root, so the hook file is looked for where git would.
HOOKS_PATH="$(cd "$TREE" 2>/dev/null && git config --get core.hooksPath)"
case "$HOOKS_PATH" in
  "") HOOKS_DIR="" ;;
  /*) HOOKS_DIR="$HOOKS_PATH" ;;
  *) HOOKS_DIR="$TREE/$HOOKS_PATH" ;;
esac
[ -n "$HOOKS_DIR" ] && [ -f "$HOOKS_DIR/pre-commit" ] || GATE+=("Vite+ git hooks not installed, so pre-commit and pre-push run nothing (fix: mise exec -- pnpm install, whose prepare script runs vp config)")

[ -d "$TREE/node_modules" ] || SETUP+=("node_modules absent, as in a fresh checkout or worktree (fix: mise exec -- pnpm install)")
[ -f "$TREE/.void/tsconfig.json" ] || SETUP+=(".void/tsconfig.json absent, so the type check cannot resolve the tsconfig it extends (fix: mise exec -- pnpm install, whose postinstall runs void prepare)")
# Void refuses to start while .env.local exists. Only the name is listed,
# never a value.
[ -e "$TREE/.env.local" ] && SETUP+=(".env.local at the root stops pnpm run dev (fix: move its values into .env, then remove it)")

ISSUES=$((${#GATE[@]} + ${#SETUP[@]}))
if [ "$ISSUES" -gt 0 ]; then
  if [ "${#GATE[@]}" -gt 0 ]; then
    echo "[env-check] This session runs DEGRADED, missing gate dependencies:"
    printf '  - %s\n' "${GATE[@]}"
    echo "[env-check] State the degrade to the user once, and report a check that could not run as \"not run\", never as passed."
  fi
  if [ "${#SETUP[@]}" -gt 0 ]; then
    echo "[env-check] Checkout setup incomplete:"
    printf '  - %s\n' "${SETUP[@]}"
  fi
else
  echo "[env-check] Gate dependencies and checkout setup look complete."
fi
exit 0
