---
description: "The checks that refuse a Bash command by its text, what each refuses, and what to run in its place"
commands: find, git add, git commit, git rm
---

# Refused Bash commands

Three checks refuse a Bash command by its text rather than prompting. The deny rules say nothing of what to run instead, so this file does.

The `permissions.deny` rules in `.claude/settings.json` refuse a `find` that starts at `.`, a parent, or an absolute, home or variable path, or that names no start at all, and one that runs, deletes or writes through what it finds (`-exec`, `-delete`, `-fprint` and the rest). Start `find` at a subdirectory, or use `git ls-files`. The same rules refuse the whole-tree staging `commits.md` forbids (`git add -A`, `-u`, `.`, `:/`, `git commit -a`, and a `git commit` or `git rm` whose pathspec is `.`) and a `git add` that names an env file, so stage paths by name.

`.claude/hooks/pre-bash-guard/pre-bash-guard.entry.ts` refuses a command that names `.env`, `.env.local`, `.env.development` or `.env.production` anywhere but in the quoted prose of a `git` or `gh` subcommand that takes a message, such as `git commit` or `gh pr create`. It catches what the deny rules cannot, such as `source`, `node -e` and `curl -d @`, and its refusal lists the subcommands whose message may name the file. It runs through `jq` and `node`, and lets every command through on a machine missing either, which `session-start-env-check.sh` reports. To mention such a file in a commit message, write it in a quoted `-m` body that holds a blank, or in a heredoc with a quoted delimiter (`<<'EOF'`) passed to `git commit -F -`.

`.claude/hooks/pre-bash-guard/pre-bash-guard.sh` runs beside it: the shell guard this repository had before the template's guard came over. It parses the command, so it refuses the forms the deny rules match only by their literal text, such as `find "."` with a quoted root, `git add '*'`, and `git -C <dir> rm .`, and a command that names an env file outside a message body. It runs through `jq` and lets a command through on a machine without it.

In a worktree-isolated session the harness also refuses a `git` command it cannot show stays inside the worktree, such as one that names `git` twice or chains `git` with other commands. Send each `git` invocation as its own Bash call, run from the worktree.
