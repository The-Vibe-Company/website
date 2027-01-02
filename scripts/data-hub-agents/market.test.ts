import { expect, test } from "bun:test";
import { batchBytes, readRevisions } from "../../src/lib/enterprise-series-store";
import { observationsDir } from "../../src/lib/observation-store";
import type { Publication } from "../../src/lib/observations";
import { scan, type Rows } from "./connector";
import { connectors } from "./market";

// Replay the original captures even after the watch archives a new edition.
const first: Publication = JSON.parse(batchBytes(readRevisions(observationsDir)[0], observationsDir));

function run(metric: string, edit?: (url: string, html: string) => string, revise?: (rows: Rows) => void) {
  const connector = connectors.find(c => c.metric === metric)!;
  const rows = structuredClone(first.context[connector.dataset]) as Rows;
  revise?.(rows);
  return scan({
    ...connector,
    extract(ctx) {
      return connector.extract({ ...ctx, read: url => edit ? edit(url, ctx.read(url)) : ctx.read(url) });
    },
  }, rows, first.proofs);
}

test("API tables distinguish standard short prompts, uncached off-peak tokens and provider base rates", () => {
  const input = run("pricing.input_usd");
  const output = run("pricing.output_usd");
  expect(input.holds).toEqual([]);
  expect(output.holds).toEqual([]);
  const pairs = new Map(input.facts.map(f => [f.key, [f.value, output.facts.find(r => r.key === f.key)?.value]]));
  expect(pairs.get("gpt-6.3-astra")).toEqual([8, 40]);
  expect(pairs.get("claude-haiku-5.5")).toEqual([0.1, 0.5]);
  expect(pairs.get("deepseek-v4-pro")).toEqual([0.66, 1.98]);
  expect(pairs.get("minimax-m4")).toEqual([0.8, 3.1]);
  // The provider table includes additional models absent from the editorial shortlist.
  expect(input.facts.find(f => f.key === "minimax-m4-highspeed")).toMatchObject({value: 1.6, related: []});
});

test("one changed output rate quarantines both sides of that price, without suppressing peers", () => {
  for (const metric of ["pricing.input_usd", "pricing.output_usd"]) {
    const { facts, holds } = run(metric, (url, html) =>
      url.includes("developers.openai.com") ? html.replace(">$40.00</span>", ">$41.00</span>") : html);
    expect(holds).toContainEqual({ key: "gpt-6.3-astra", reason: "EDITORIAL_MISMATCH" });
    expect(facts.some(f => f.key === "gpt-6.3-astra")).toBeFalse();
    expect(facts.some(f => f.key === "gpt-6.2-sol")).toBeTrue();
  }
});

test("unrecognized table, swapped billing interval and conflicting translation fail closed", () => {
  const price = run("pricing.input_usd", (url, html) => html.replaceAll("1M OUTPUT TOKENS", "100K OUTPUT TOKENS"));
  expect(price.facts.some(f => f.key.startsWith("deepseek"))).toBeFalse();
  expect(price.holds).toContainEqual({key: "api-docs.deepseek.com", reason: "MISSING_OR_CHANGED_TABLE"});
  const monthly = run("coding.monthly_usd",
    (url, html) => html.replaceAll("per user / month", "per user / year"),
    rows => { rows.en.find(r => r.id === "coding-01")!.valueInput = 18; });
  expect(monthly.facts.some(f => f.key === "github-copilot-pro")).toBeFalse();
  expect(monthly.holds).toContainEqual({key: "claude-pro", reason: "EDITORIAL_MISMATCH"});
  expect(monthly.facts.find(f => f.key === "github-copilot-business")?.value).toBe(19);
});

test("individual subscriptions and assigned seats use the correct billing period", () => {
  const { facts, holds } = run("coding.monthly_usd");
  expect(holds).toEqual([]);
  const rates = Object.fromEntries(facts.map(f => [f.key, f.value]));
  expect(rates).toEqual({
    "github-copilot-pro": 10, "github-copilot-pro-plus": 39, "github-copilot-max": 100,
    "github-copilot-business": 19, "github-copilot-enterprise": 39,
    "claude-pro": 17, "devin-pro": 20, "devin-max": 200,
  });
});

test("announcement dates use primary publication fields and reject conflicts, unrelated dates and invalid days", () => {
  const { facts, holds } = run("releases.announcement", (url, html) => {
    if (url.endsWith("/claude-3-7-sonnet")) return html.replace('property="article:published_time"', 'property="article:modified_time"');
    if (url.endsWith("/news250120/")) return html.replaceAll("2025/01/20", "2025/02/30");
    return html;
  });
  const dates = new Map(facts.map(f => [f.key, f.value]));
  expect(dates.get("rel-37")).toBe(20190214);
  expect(dates.get("rel-38")).toBe(20200528);
  expect(dates.get("rel-19")).toBe(20261221);
  expect(dates.get("rel-22")).toBe(20260910);
  expect(dates.get("rel-69")).toBe(20240919);
  for (const key of ["rel-01", "rel-02", "rel-18", "rel-62", "rel-63"]) {
    expect(dates.has(key)).toBeFalse();
    expect(holds.some(h => h.key === key)).toBeTrue();
  }
});
