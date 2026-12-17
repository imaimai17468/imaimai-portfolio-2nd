// Prints the site's page views from Cloudflare Web Analytics as Markdown
// tables. It reads with the `cf` sign-in on this machine:
//
//     mise exec -- pnpm run analytics                           # last 30 days
//     mise exec -- pnpm run analytics --days 7
//     mise exec -- pnpm run analytics --path /blog/site-tech    # one page
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
  buildQueries,
  formatReport,
  parseOptions,
  pickAccount,
  settleAnswer,
  type Query,
  type Table,
} from "./analytics.ts";

const run = promisify(execFile);

async function cf(args: readonly string[]): Promise<unknown> {
  const { stdout } = await run("cf", ["-q", ...args], {
    maxBuffer: 16 * 1024 * 1024,
  });
  return JSON.parse(stdout);
}

const options = parseOptions(process.argv.slice(2));
if (options.kind === "error") {
  console.error(options.message);
  process.exit(1);
}

const account = pickAccount(await cf(["accounts", "list"]));
if (account.kind === "error") {
  console.error(account.message);
  process.exit(1);
}

async function readTable(query: Query, attempt = 1): Promise<Table> {
  const answer = await cf(["sql", "query", query.sql]);
  const step = settleAnswer(query.title, answer, attempt);
  if (step.kind === "retry") return readTable(query, attempt + 1);
  if (step.kind === "error") throw new Error(step.message);
  return step.table;
}

const tables = await buildQueries(account.value, options.value).reduce<
  Promise<Table[]>
>(
  async (done, query) => [...(await done), await readTable(query)],
  Promise.resolve([])
);
console.log(formatReport(options.value, tables));
