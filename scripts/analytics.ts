// The decisions behind `pnpm run analytics`: which options were given, which
// Cloudflare account to read, the SQL for each table, and how the answers are
// printed. analytics.entry.ts runs `cf` and hands its output here.

export const SITE_HOST = "imaim.ai";
const DEFAULT_DAYS = 30;
const MAX_DAYS = 365;
const ROW_LIMIT = 30;
const SAFE_PATH = /^\/[\w\-./]*$/u;
const ACCOUNT_TAG = /^[0-9a-f]{32}$/u;

export type Options = { days: number; path?: string };

export type Parsed<T> =
  | { kind: "ok"; value: T }
  | { kind: "error"; message: string };

export type Query = { title: string; sql: string };

// sampling is the share of events Cloudflare read for the answer, as its
// abr_multiplier gives it: 1 read them all, 10 read one in ten and scaled up.
export type Table = {
  title: string;
  rows: Record<string, string>[];
  sampling: number;
};

export type Step =
  | { kind: "done"; table: Table }
  | { kind: "retry" }
  | { kind: "error"; message: string };

const MAX_ATTEMPTS = 4;

export function parseOptions(argv: readonly string[]): Parsed<Options> {
  let days = DEFAULT_DAYS;
  let path: string | undefined;
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    const value = argv[index + 1];
    if (flag === "--days") {
      days = Number(value);
      if (!Number.isInteger(days) || days < 1 || days > MAX_DAYS) {
        return {
          kind: "error",
          message: `--days takes a whole number from 1 to ${MAX_DAYS}.`,
        };
      }
      index += 1;
    } else if (flag === "--path") {
      if (value === undefined || !SAFE_PATH.test(value)) {
        return {
          kind: "error",
          message: "--path takes a site path such as /blog/site-tech.",
        };
      }
      path = value;
      index += 1;
    } else {
      return { kind: "error", message: `Unknown option: ${flag}` };
    }
  }
  return { kind: "ok", value: path === undefined ? { days } : { days, path } };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function pickAccount(accounts: unknown): Parsed<string> {
  if (!Array.isArray(accounts)) {
    return {
      kind: "error",
      message: "`cf accounts list` did not return a list.",
    };
  }
  const [account, ...others]: unknown[] = accounts;
  if (account === undefined) {
    return {
      kind: "error",
      message: "`cf accounts list` returned no account.",
    };
  }
  if (others.length > 0) {
    return {
      kind: "error",
      message:
        "`cf accounts list` returned several accounts; sign in to the one that serves the site.",
    };
  }
  const id = isRecord(account) ? account.id : undefined;
  if (typeof id !== "string" || !ACCOUNT_TAG.test(id)) {
    return { kind: "error", message: "`cf accounts list` gave no account id." };
  }
  return { kind: "ok", value: id };
}

export function buildQueries(accountTag: string, options: Options): Query[] {
  const filters = [
    `accountTag = '${accountTag}'`,
    `requestHost = '${SITE_HOST}'`,
    "bot = 0",
    `timestamp >= NOW() - INTERVAL '${options.days}' DAY`,
    ...(options.path === undefined ? [] : [`requestPath = '${options.path}'`]),
  ].join(" AND ");
  const countBy = (title: string, column: string, label: string): Query => ({
    sql: `SELECT ${column} AS ${label}, COUNT(*) AS views FROM events.rumPageloadEvents WHERE ${filters} GROUP BY ${label} ORDER BY views DESC LIMIT ${ROW_LIMIT} FORMAT JSON`,
    title,
  });
  return [
    ...(options.path === undefined
      ? [countBy("Page views by path", "requestPath", "path")]
      : []),
    countBy("Referrers", "refererHost", "referrer"),
    countBy("Devices", "deviceType", "device"),
    {
      sql: `SELECT toDate(timestamp) AS day, COUNT(*) AS views FROM events.rumPageloadEvents WHERE ${filters} GROUP BY day ORDER BY day LIMIT ${MAX_DAYS} FORMAT JSON`,
      title: "Page views by day",
    },
  ];
}

function formatCell(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
}

function readRows(data: unknown[]): Record<string, string>[] {
  return data
    .filter(isRecord)
    .map((row) =>
      Object.fromEntries(
        Object.entries(row).map(([column, value]) => [
          column,
          formatCell(value),
        ])
      )
    );
}

export function settleAnswer(
  title: string,
  answer: unknown,
  attempt: number
): Step {
  const data = isRecord(answer) ? answer.data : undefined;
  if (!Array.isArray(data)) {
    return {
      kind: "error",
      message: `${title}: cf sql query returned no rows.`,
    };
  }
  const statistics = isRecord(answer) ? answer.statistics : undefined;
  const multiplier = isRecord(statistics) ? statistics.abr_multiplier : 1;
  const sampling = typeof multiplier === "number" ? multiplier : 1;
  if (sampling > 1 && attempt < MAX_ATTEMPTS) return { kind: "retry" };
  return { kind: "done", table: { rows: readRows(data), sampling, title } };
}

const formatLine = (cells: readonly string[]) => `| ${cells.join(" | ")} |`;

function formatTable(table: Table): string {
  const heading = `## ${table.title}`;
  const [first] = table.rows;
  const note =
    table.sampling > 1
      ? `\n\nRead from one event in ${table.sampling}, so these counts are rough.`
      : "";
  if (first === undefined) return `${heading}${note}\n\nNo page views.`;
  const columns = Object.keys(first);
  return [
    `${heading}${note}`,
    "",
    formatLine(columns),
    formatLine(columns.map(() => "---")),
    ...table.rows.map((row) =>
      formatLine(columns.map((column) => row[column] || "(none)"))
    ),
  ].join("\n");
}

export function formatReport(
  options: Options,
  tables: readonly Table[]
): string {
  const scope =
    options.path === undefined ? SITE_HOST : `${SITE_HOST}${options.path}`;
  const intro = `# ${scope}, last ${options.days} days\n\nCloudflare Web Analytics, bots excluded. Counts are estimates from sampled events.`;
  return [intro, ...tables.map(formatTable)].join("\n\n");
}
