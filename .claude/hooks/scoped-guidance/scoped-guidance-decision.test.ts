import { describe, expect, it } from "vite-plus/test";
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

const PROJECT = "/repo";

const payload = (overrides: Partial<HookPayload>): HookPayload => ({
  agentId: "",
  cwd: PROJECT,
  event: "PreToolUse",
  sessionId: "s1",
  toolInput: {},
  toolName: "Read",
  ...overrides,
});

const rule = (overrides: Partial<ScopedRule>): ScopedRule => ({
  commands: [],
  events: [],
  name: "rule.md",
  patterns: [],
  ...overrides,
});

describe(parseHookPayload, () => {
  it("should read the fields the hook uses and default the absent ones to empty", () => {
    expect(
      parseHookPayload(
        JSON.stringify({
          cwd: "/repo",
          hook_event_name: "PreToolUse",
          tool_input: { command: "ls", file_path: "a.ts", other: 1 },
          tool_name: "Bash",
        })
      )
    ).toStrictEqual({
      agentId: "",
      cwd: "/repo",
      event: "PreToolUse",
      sessionId: "",
      toolInput: { command: "ls", file_path: "a.ts" },
      toolName: "Bash",
    });
  });

  it("should drop tool input fields that are not strings", () => {
    expect(
      parseHookPayload(
        JSON.stringify({
          agent_id: "a",
          cwd: "/repo",
          hook_event_name: "PostToolUse",
          session_id: "s",
          tool_input: { command: 1 },
        })
      )?.toolInput
    ).toStrictEqual({});
  });

  it("should read a tool input that is not an object as empty", () => {
    expect(
      parseHookPayload(
        JSON.stringify({
          cwd: "/repo",
          hook_event_name: "UserPromptSubmit",
          tool_input: ["x"],
        })
      )?.toolInput
    ).toStrictEqual({});
  });

  it.each([
    ["text that is not JSON", "{"],
    ["JSON that is not an object", "[]"],
    ["JSON null", "null"],
    ["a payload without cwd", JSON.stringify({ hook_event_name: "Stop" })],
    [
      "an event the hook does not answer",
      JSON.stringify({ cwd: "/repo", hook_event_name: "Stop" }),
    ],
  ])("should refuse %s", (_label, stdin) => {
    expect(parseHookPayload(stdin)).toBeUndefined();
  });
});

describe(parseScopedRule, () => {
  it("should read a comma-separated string, a flow list and a block list", () => {
    const text = [
      "---",
      'description: "x"',
      'paths: "**/*.ts, pages/**"',
      "commands: [git commit, 'gh pr create']",
      "events:",
      "  - UserPromptSubmit",
      '  - "Stop"',
      "other: y",
      "---",
      "# Body",
    ].join("\n");
    expect(parseScopedRule("a.md", text)).toStrictEqual({
      commands: ["git commit", "gh pr create"],
      events: ["UserPromptSubmit"],
      name: "a.md",
      patterns: ["**/*.ts", "pages/**"],
    });
  });

  it("should read a block list that runs to the end of the frontmatter", () => {
    const text = "---\ncommands:\n  - find\n---\n";
    expect(parseScopedRule("b.md", text)?.commands).toStrictEqual(["find"]);
  });

  it("should drop empty items", () => {
    const text = "---\npaths: a.ts,, b.ts,\n---\n";
    expect(parseScopedRule("c.md", text)?.patterns).toStrictEqual([
      "a.ts",
      "b.ts",
    ]);
  });

  it.each([
    ["no frontmatter", "# Title\n"],
    ["an unclosed frontmatter", "---\npaths: a.ts\n"],
    ["a frontmatter with no trigger", '---\ndescription: "x"\n---\n'],
    ["only events the hook does not answer", "---\nevents: Stop\n---\n"],
  ])("should return undefined for %s", (_label, text) => {
    expect(parseScopedRule("d.md", text)).toBeUndefined();
  });
});

describe(callFacts, () => {
  it("should read the file a Read, Edit or Write call names, relative to the project", () => {
    expect(
      callFacts(
        payload({ toolInput: { file_path: "/repo/pages/a.tsx" } }),
        PROJECT,
        []
      )
    ).toStrictEqual({
      command: "",
      event: "PreToolUse",
      paths: ["pages/a.tsx"],
    });
  });

  it("should read nothing from a file tool call that names no file", () => {
    expect(callFacts(payload({}), PROJECT, []).paths).toStrictEqual([]);
  });

  it("should read nothing from a tool that names no path", () => {
    expect(
      callFacts(
        payload({ toolInput: { file_path: "a.ts" }, toolName: "Grep" }),
        PROJECT,
        []
      ).paths
    ).toStrictEqual([]);
  });

  it("should read the paths and the command of a Bash call", () => {
    expect(
      callFacts(
        payload({
          cwd: "/repo/pages",
          toolInput: {
            command: String.raw`sed -n 1,20p \(home\)/index.tsx $CLAUDE_PROJECT_DIR/src/styles.css /etc/hosts.txt`,
          },
          toolName: "Bash",
        }),
        PROJECT,
        []
      )
    ).toStrictEqual({
      command: String.raw`sed -n 1,20p \(home\)/index.tsx $CLAUDE_PROJECT_DIR/src/styles.css /etc/hosts.txt`,
      event: "PreToolUse",
      paths: ["pages/(home)/index.tsx", "src/styles.css"],
    });
  });

  it("should read a Bash call without a command as empty", () => {
    expect(callFacts(payload({ toolName: "Bash" }), PROJECT, [])).toStrictEqual(
      { command: "", event: "PreToolUse", paths: [] }
    );
  });

  it("should leave out the project root itself", () => {
    expect(
      callFacts(payload({ toolInput: { file_path: "/repo" } }), PROJECT, [])
        .paths
    ).toStrictEqual([]);
  });

  it("should leave out the parent of the project root", () => {
    expect(
      callFacts(payload({ toolInput: { file_path: "/" } }), PROJECT, []).paths
    ).toStrictEqual([]);
  });

  it("should read the changed files after a Bash call", () => {
    expect(
      callFacts(
        payload({
          event: "PostToolUse",
          toolInput: { command: "pnpm exec vp fmt ." },
          toolName: "Bash",
        }),
        PROJECT,
        ["pages/a.css"]
      ).paths
    ).toStrictEqual(["pages/a.css"]);
  });

  it("should read neither paths nor a command from a prompt", () => {
    expect(
      callFacts(payload({ event: "UserPromptSubmit", toolName: "" }), PROJECT, [
        "pages/a.css",
      ])
    ).toStrictEqual({ command: "", event: "UserPromptSubmit", paths: [] });
  });
});

describe(reachesFor, () => {
  const facts = {
    command: "",
    event: "PreToolUse",
    paths: [],
  } as const;

  it("should reach a rule whose events list the event", () => {
    expect(reachesFor([rule({ events: ["PreToolUse"] })], facts)).toStrictEqual(
      [{ reason: "fired PreToolUse", rule: rule({ events: ["PreToolUse"] }) }]
    );
  });

  it("should reach a rule whose paths cover a reached file", () => {
    const scoped = rule({ patterns: ["pages/**/*.css"] });
    expect(
      reachesFor([scoped], { ...facts, paths: ["src/a.ts", "pages/x/a.css"] })
    ).toStrictEqual([{ reason: "reached pages/x/a.css", rule: scoped }]);
  });

  it.each([
    "git commit -m x",
    "cd x && git commit",
    "GIT_EDITOR=true git commit",
    "if true; then git commit; fi",
    "(git commit)",
  ])("should reach a rule whose command runs in %j", (command) => {
    const scoped = rule({ commands: ["git commit"] });
    expect(reachesFor([scoped], { ...facts, command })).toStrictEqual([
      { reason: "ran `git commit`", rule: scoped },
    ]);
  });

  it.each(['echo "no git commits"', "git commit-tree x", "mygit commit"])(
    "should not reach a rule from %j",
    (command) => {
      expect(
        reachesFor([rule({ commands: ["git commit"] })], { ...facts, command })
      ).toStrictEqual([]);
    }
  );

  it("should keep the order the rules arrived in", () => {
    const first = rule({ events: ["PreToolUse"], name: "a.md" });
    const second = rule({ events: ["PreToolUse"], name: "b.md" });
    expect(
      reachesFor([first, second], facts).map((reach) => reach.rule.name)
    ).toStrictEqual(["a.md", "b.md"]);
  });
});

describe(markerPrefix, () => {
  it("should join the file-name-safe ids under the temp directory", () => {
    expect(markerPrefix("s/1", "a.b", "/tmp")).toBe(
      "/tmp/claude-scoped-guidance-s1-ab"
    );
  });

  it("should return undefined where neither id holds a safe character", () => {
    expect(markerPrefix("", "/.", "/tmp")).toBeUndefined();
  });
});

describe(ruleMarker, () => {
  it("should append the rule's file-name-safe name", () => {
    expect(ruleMarker("/tmp/p", "prose.md")).toBe("/tmp/p-prosemd");
  });
});

describe(completeMarker, () => {
  it("should carry the rule file count", () => {
    expect(completeMarker("/tmp/p", 7)).toBe("/tmp/p.complete-7");
  });
});

describe(rulesCountedForCompletion, () => {
  const promptOnly = rule({ events: ["UserPromptSubmit"], name: "p.md" });
  const pathRule = rule({ name: "a.md", patterns: ["**"] });
  const commandRule = rule({ commands: ["find"], name: "c.md" });
  const toolEvent = rule({ events: ["PostToolUse"], name: "e.md" });

  it("should count every rule for a main session", () => {
    expect(rulesCountedForCompletion([promptOnly, pathRule], "")).toStrictEqual(
      [promptOnly, pathRule]
    );
  });

  it("should leave out a prompt-only rule for a subagent", () => {
    expect(
      rulesCountedForCompletion(
        [promptOnly, pathRule, commandRule, toolEvent],
        "agent"
      )
    ).toStrictEqual([pathRule, commandRule, toolEvent]);
  });
});

describe(hookOutput, () => {
  it("should print nothing where no rule was reached first", () => {
    expect(hookOutput("PreToolUse", [])).toBe("");
  });

  it("should point at each reached rule by its path", () => {
    const printed = hookOutput("UserPromptSubmit", [
      { reason: "fired UserPromptSubmit", rule: rule({ name: "replies.md" }) },
      { reason: "ran `git add`", rule: rule({ name: "commits.md" }) },
    ]);
    expect(JSON.parse(printed)).toStrictEqual({
      hookSpecificOutput: {
        additionalContext: [
          ".claude/hooks/guidance/replies.md applies because this session fired UserPromptSubmit. Read .claude/hooks/guidance/replies.md completely before continuing. This hook names it once per session.",
          ".claude/hooks/guidance/commits.md applies because this session ran `git add`. Read .claude/hooks/guidance/commits.md completely before continuing. This hook names it once per session.",
        ].join("\n"),
        hookEventName: "UserPromptSubmit",
      },
    });
  });
});
