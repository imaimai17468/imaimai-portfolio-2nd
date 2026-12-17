import { describe, expect, it } from "vite-plus/test";
import {
  buildQueries,
  formatReport,
  parseOptions,
  pickAccount,
  settleAnswer,
} from "./analytics";

const ACCOUNT = "0123456789abcdef0123456789abcdef";

describe(parseOptions, () => {
  it("should read 30 days of the whole site when given nothing", () => {
    expect(parseOptions([])).toEqual({ kind: "ok", value: { days: 30 } });
  });

  it("should read the days and the path it is given", () => {
    expect(parseOptions(["--days", "7", "--path", "/blog/site-tech"])).toEqual({
      kind: "ok",
      value: { days: 7, path: "/blog/site-tech" },
    });
  });

  it.each([
    [["--days", "0"]],
    [["--days", "1.5"]],
    [["--days"]],
    [["--path", "/a' OR 1=1"]],
    [["--path", "blog"]],
    [["--path"]],
    [["--verbose"]],
  ])("should refuse %j", (argv) => {
    expect(parseOptions(argv).kind).toBe("error");
  });
});

describe(pickAccount, () => {
  it("should take the only account", () => {
    expect(pickAccount([{ id: ACCOUNT }])).toEqual({
      kind: "ok",
      value: ACCOUNT,
    });
  });

  it.each([
    [[]],
    [[{ id: ACCOUNT }, { id: ACCOUNT }]],
    [[{ id: "not-an-id" }]],
    [{ id: ACCOUNT }],
    [[null]],
  ])("should refuse %j", (accounts) => {
    expect(pickAccount(accounts).kind).toBe("error");
  });
});

describe(buildQueries, () => {
  it("should count the site's pages, referrers, devices and days", () => {
    const queries = buildQueries(ACCOUNT, { days: 7 });
    expect(queries.map((query) => query.title)).toEqual([
      "Page views by path",
      "Referrers",
      "Devices",
      "Page views by day",
    ]);
    expect(queries[0]?.sql).toContain(
      `accountTag = '${ACCOUNT}' AND requestHost = 'imaim.ai' AND bot = 0 AND timestamp >= NOW() - INTERVAL '7' DAY`
    );
  });

  it("should narrow every table to one page and drop the table of paths", () => {
    const queries = buildQueries(ACCOUNT, { days: 30, path: "/blog/a" });
    expect(queries.map((query) => query.title)).not.toContain(
      "Page views by path"
    );
    for (const query of queries) {
      expect(query.sql).toContain("requestPath = '/blog/a'");
    }
  });
});

function answer(abrMultiplier: number) {
  return {
    data: [
      { path: "/blog", views: 12 },
      { path: null, views: "3" },
    ],
    statistics: { abr_multiplier: abrMultiplier },
  };
}

describe(settleAnswer, () => {
  it("should read each row's values as text once every event was read", () => {
    expect(settleAnswer("Paths", answer(1), 1)).toEqual({
      kind: "done",
      table: {
        rows: [
          { path: "/blog", views: "12" },
          { path: "", views: "3" },
        ],
        sampling: 1,
        title: "Paths",
      },
    });
  });

  it("should ask again while Cloudflare read only part of the events", () => {
    expect(settleAnswer("Paths", answer(10), 1)).toEqual({ kind: "retry" });
  });

  it("should keep a sampled answer after the last attempt", () => {
    const step = settleAnswer("Paths", answer(10), 4);
    expect(step.kind === "done" && step.table.sampling).toBe(10);
  });

  it("should refuse an answer without rows", () => {
    expect(settleAnswer("Paths", { errors: [] }, 1).kind).toBe("error");
  });
});

describe(formatReport, () => {
  it("should print each table in Markdown, naming an empty value", () => {
    const report = formatReport({ days: 7 }, [
      {
        rows: [
          { referrer: "t.co", views: "12" },
          { referrer: "", views: "3" },
        ],
        sampling: 1,
        title: "Referrers",
      },
      { rows: [], sampling: 10, title: "Devices" },
    ]);
    expect(report).toContain("# imaim.ai, last 7 days");
    expect(report).toContain(
      "## Referrers\n\n| referrer | views |\n| --- | --- |\n| t.co | 12 |\n| (none) | 3 |"
    );
    expect(report).toContain(
      "## Devices\n\nRead from one event in 10, so these counts are rough.\n\nNo page views."
    );
  });
});
