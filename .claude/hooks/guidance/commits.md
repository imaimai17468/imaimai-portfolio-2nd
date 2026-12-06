---
description: "How work is split into commits, how a commit message and a pull request are written, how history is kept, and how a review is answered"
commands: git add, git commit, git rebase, git push, gh pr create, gh pr edit, gh pr comment, gh pr review
---

# Commits and Pull Requests

- **Commit only after the user confirms.** A commit the user has not approved in this conversation waits, however small.
- **One commit = one purpose.** Where two changes could be reverted independently, split them, and a drive-by fix is always its own commit. One review finding is one commit, so a round that raised four findings lands four commits. Never `git add -A`, `git add .`, or `git commit -a`. Stage explicit paths, and use `git add -p` to split hunks within a file.
- First line states **what improves**, not what you did. Prefixes: `feat` / `fix` / `refactor` / `test` / `docs` / `chore` (intent-based). Body in Japanese, and `fix`/`refactor` include a *why* line. End with a `Co-Authored-By:` trailer crediting the current model.
- **The pre-commit hook checks the staged files and the pre-push hook checks the project.** `vite.config.ts`'s `staged` block runs lint and the format check on what is staged, and the pre-push hook runs `pnpm run check`. Let both run, and fix what they report rather than skipping them.
- **Add to history rather than rewrite it.** `.claude/settings.json` denies `git push --force`, `-f` and `--force-with-lease`, `git commit --amend` and `git rebase -i`, so a fix lands as a new commit on top.
- **Answer every review comment in its thread.** Name the change you made, or the reason none was needed. Where you judge the finding wrong, the user decides: give them the problem the reviewer found, the change the reviewer asked for, and your reason for refusing, so they can decide without reading the thread.
- **Name a PR or an issue by the work it carries**, such as `シェアのカードが LINE Seed JP で描かれる` rather than `#92` alone, and link the PR rather than a commit SHA, because the PR holds the reason for the change.
