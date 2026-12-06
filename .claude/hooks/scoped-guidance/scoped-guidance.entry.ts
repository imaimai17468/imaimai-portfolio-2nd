/**
 * Point the model at a rule from `.claude/hooks/guidance/` once per session,
 * and again once the session is compacted, as additionalContext, when the
 * session reaches a file its `paths` cover, runs a command its `commands`
 * name, or fires an event its `events` list.
 * scoped-guidance.sh runs it with node for PreToolUse, PostToolUse and
 * UserPromptSubmit.
 *
 * Every judgment is in scoped-guidance-decision.ts, and this file reads the
 * payload, the rule files, git and the markers, and prints what the decision
 * returns.
 *
 * The context is advisory, so every failure here exits 0 and prints nothing: a
 * hook that cannot decide must not stand between the model and its call.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { text } from "node:stream/consumers";
import {
  callFacts,
  completeMarker,
  hookOutput,
  markerPrefix,
  parseHookPayload,
  parseScopedRule,
  reachesFor,
  rulesCountedForCompletion,
  ruleMarker,
} from "./scoped-guidance-decision.ts";
import type { HookPayload, ScopedRule } from "./scoped-guidance-decision.ts";

/** The `.md` files under `.claude/hooks/guidance/`, and the scoped rules among them. */
interface RuleFiles {
  readonly count: number;
  readonly rules: readonly ScopedRule[];
}

const readRuleFiles = (projectDir: string): RuleFiles => {
  const dir = path.join(projectDir, ".claude/hooks/guidance");
  const names = fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .toSorted();
  const rules = names.flatMap((name) => {
    const rule = parseScopedRule(
      name,
      fs.readFileSync(path.join(dir, name), "utf-8")
    );
    return rule === undefined ? [] : [rule];
  });
  return { count: names.length, rules };
};

const gitLines = (projectDir: string, args: readonly string[]): string[] =>
  execFileSync("git", args, { cwd: projectDir, encoding: "utf-8" })
    .split("\n")
    .filter((line) => line !== "");

/**
 * Files that differ from the index, staged files that differ from HEAD, and
 * untracked files git does not ignore. Read only after a Bash call, the one
 * event whose decision uses them.
 */
const changedFiles = (payload: HookPayload, projectDir: string): string[] => {
  if (payload.event !== "PostToolUse") {
    return [];
  }
  return [
    ...gitLines(projectDir, [
      "ls-files",
      "--modified",
      "--others",
      "--exclude-standard",
    ]),
    ...gitLines(projectDir, ["diff", "--name-only", "--cached", "--relative"]),
  ];
};

/**
 * `mkdir` both tests and claims the marker in one step, so of several calls
 * Claude Code issued together exactly one points at the rule, and it refuses
 * an existing path, so a marker another user created is not followed.
 */
const claimsFirstReach = (prefix: string | undefined, rule: ScopedRule) => {
  if (prefix === undefined) {
    return true;
  }
  try {
    fs.mkdirSync(ruleMarker(prefix, rule.name));
    return true;
  } catch {
    return false;
  }
};

const markCompleteWhenAllReached = (
  prefix: string | undefined,
  ruleFiles: RuleFiles,
  agentId: string
): void => {
  if (
    prefix !== undefined &&
    rulesCountedForCompletion(ruleFiles.rules, agentId).every((rule) =>
      fs.existsSync(ruleMarker(prefix, rule.name))
    )
  ) {
    fs.mkdirSync(completeMarker(prefix, ruleFiles.count), { recursive: true });
  }
};

const run = (
  stdin: string,
  projectDir: string | undefined,
  tmpDir: string
): string => {
  const payload = parseHookPayload(stdin);
  if (payload === undefined) {
    return "";
  }
  const root = projectDir ?? payload.cwd;
  const ruleFiles = readRuleFiles(root);
  const reaches = reachesFor(
    ruleFiles.rules,
    callFacts(payload, root, changedFiles(payload, root))
  );
  if (reaches.length === 0) {
    return "";
  }
  const prefix = markerPrefix(payload.sessionId, payload.agentId, tmpDir);
  const reachedFirst = reaches.filter((reach) =>
    claimsFirstReach(prefix, reach.rule)
  );
  markCompleteWhenAllReached(prefix, ruleFiles, payload.agentId);
  return hookOutput(payload.event, reachedFirst);
};

try {
  const printed = run(
    await text(process.stdin),
    process.env.CLAUDE_PROJECT_DIR,
    process.env.SCOPED_GUIDANCE_TMP ?? os.tmpdir()
  );
  if (printed !== "") {
    console.log(printed);
  }
} catch {
  process.exitCode = 0;
}
