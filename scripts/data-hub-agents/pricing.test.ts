import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { hash } from "../../src/lib/enterprise-series-store";
import { editorial, scan, type Rows } from "./connector";
import { plan, registry, replayObservation } from "./observations";
import { connectors } from "./pricing";

const dataset = "prix-modeles-ia";
const expected: Record<string, Record<string, number>> = {
  "pricing.api_input_usd": { "prix-08": 2, "prix-17": 0.3, "prix-43": 1 },
  "pricing.api_output_usd": { "prix-08": 10, "prix-17": 1.2, "prix-43": 3 },
  "pricing.batch_input_usd": { "prix-18": 4 },
  "pricing.batch_output_usd": { "prix-18": 20 },
  "pricing.batch_discount_pct": { "prix-19": 50, "prix-20": 50 },
  "pricing.monthly_usd": {
    "prix-24": 17, "prix-25": 100, "prix-26": 200,
    "prix-35": 10, "prix-36": 39, "prix-37": 100, "prix-40": 8,
  },
  "pricing.seat_usd": { "prix-32": 20, "prix-33": 20 },
};

// Reduced markup and embedded table data from the 2027-01-01 captures
// (Grok 5 uses -002). Keep the original URLs, including pre-redirect hosts.
const french = editorial(dataset).fr;
const fixtures = new Map([
  ["prix-08", "kimi"], ["prix-43", "grok"], ["prix-18", "openai"],
  ["prix-19", "anthropic"], ["prix-20", "google"], ["prix-24", "claude"],
  ["prix-35", "copilot"], ["prix-40", "x"],
].map(([id, file]) => [
  french.find(r => r.id === id)!.url,
  readFileSync(new URL("./fixtures/pricing/" + file + ".html", import.meta.url), "utf8"),
]));

function fixture(metric: string, edit = (s: string) => s, revise?: (rows: Rows) => void) {
  const rows = editorial(dataset);
  revise?.(rows);
  const holds: string[] = [];
  const facts = registry.get(metric)!.extract({
    rows, read: url => edit(fixtures.get(url)!), hold: key => holds.push(key),
  });
  return { facts, holds };
}

for (const connector of connectors) {
  const { metric } = connector;
  test(metric + " agrees with both editions on stored extracts and full archive", () => {
    expect(registry.get(metric)).toBe(connector);
    const small = fixture(metric);
    const full = scan(connector);
    expect(small.holds).toEqual([]);
    expect(full.holds).toEqual([]);
    expect(small.facts).toEqual(full.facts);
    expect(Object.fromEntries(full.facts.map(f => [f.key, f.value]))).toEqual(expected[metric]);
    for (const fact of full.facts) {
      expect(fact.related).toEqual([fact.key]);
      expect(fact.sources).toEqual([french.find(r => r.id === fact.key)!.url]);
      expect(full.proofs[fact.sources[0]]).toBeDefined();
    }
  });
}

test("changed model, direction, rate or tier blocks both sides of the pair", () => {
  for (const side of ["input", "output"]) {
    const api = "pricing.api_" + side + "_usd";
    expect(fixture(api, s => s.replaceAll("kimi-k3.1-pro`", "kimi-k3.1-pro-highspeed`")).holds).toEqual(["prix-08"]);
    expect(fixture(api, s => s.replace("title:`Input`", "title:`Cached Input`")).holds).toEqual(["prix-08", "prix-17"]);
    expect(fixture(api, s => s.replace("beta price", "list price")).holds).toEqual(["prix-43"]);
    expect(fixture(api, s => s.replaceAll("$3.00", "$3.50")).holds).toEqual(["prix-43"]);
    expect(fixture("pricing.batch_" + side + "_usd", s => s.replace('"batch"', '"standard"')).holds).toEqual(["prix-18"]);
  }
});

test("discounts require explicit Batch wording and matching bilingual percentages", () => {
  const metric = "pricing.batch_discount_pct";
  expect(fixture(metric, s => s.replace("both input and output", "input")).holds).toEqual(["prix-19"]);
  expect(fixture(metric, s => s.replace("Batch API", "Caching")).holds).toEqual(["prix-19", "prix-20"]);
  expect(fixture(metric, undefined, rows => {
    rows.en.find(r => r.id === "prix-19")!.figure = "40% discount";
    rows.fr.find(r => r.id === "prix-20")!.figure = "40 % de réduction";
  }).holds).toEqual(["prix-19", "prix-20"]);
});

test("billing frequency, seat type and original source must agree", () => {
  const monthly = "pricing.monthly_usd";
  expect(fixture(monthly, s => s.replace("pro_annual", "pro_monthly").replace("max_20x_monthly", "max_5x_monthly")).holds)
    .toEqual(["prix-24", "prix-25", "prix-26"]);
  expect(fixture(monthly, s => s.replaceAll("per user / month", "per user / year")).holds).toEqual(["prix-35", "prix-36", "prix-37"]);
  expect(fixture(monthly, s => s.replace("Monthly", "Annual")).holds).toEqual(["prix-40"]);
  expect(fixture("pricing.seat_usd", s => s.replace("Standard seat", "Premium seat").replace("tax, billed annually", "tax, billed monthly")).holds)
    .toEqual(["prix-32", "prix-33"]);
  expect(fixture(monthly, undefined, rows => {
    rows.en.find(r => r.id === "prix-40")!.url = "https://docs.grok.com/x-subscription/pricing";
  }).holds).toEqual(["prix-40"]);
});

test("new metrics replay from frozen evidence in memory", () => {
  const state = { groups: new Map(), prior: [], inputs: new Map() };
  const requests = Object.entries(expected).flatMap(([metric, prices]) =>
    Object.keys(prices).map(key => ({ v: 2 as const, dataset, metric, key, expected: null })));
  const { raw, decisions } = plan(state, requests);
  expect(decisions.every(d => d.status === "ADD")).toBeTrue();
  replayObservation(state, hash(raw!), raw!, true);
  expect(state.groups.size).toBe(connectors.length);
});
