import { expect, test } from "bun:test";
import { hash } from "../../src/lib/enterprise-series-store";
import { connectors } from "./coding";
import { archive, editorial, scan } from "./connector";
import { plan, registry, replayObservation } from "./observations";

const dataset = "coding-agents";
const expected: Record<string, Record<string, number>> = {
  "coding.monthly_usd": {
    "coding-01": 17, "coding-06": 10, "coding-07": 39, "coding-08": 100,
    "coding-09": 20, "coding-10": 200, "coding-16": 19, "coding-17": 39,
  },
  "coding.subscription_usd": {
    "coding-02": 100, "coding-03": 200, "coding-11": 19, "coding-18": 80, "coding-36": 8, "coding-38": 0,
  },
  "coding.seat_usd": { "coding-14": 20, "coding-37": 30, "coding-39": 20 },
};

for (const [metric, prices] of Object.entries(expected)) {
  const connector = registry.get(metric)!;
  test(metric + " replays both languages from the cited archives", () => {
    const rows = editorial(dataset);
    const { facts, holds, proofs } = scan(connector, rows);
    expect(holds).toEqual([]);
    expect(Object.fromEntries(facts.map(f => [f.related![0], f.value]))).toEqual(prices);
    for (const fact of facts) {
      const [id] = fact.related!;
      expect(proofs[fact.sources[0]]).toBeDefined();
      for (const [i, locale] of (["fr", "en"] as const).entries()) {
        const row = rows[locale].find(r => r.id === id)!;
        expect(fact.name[i]).toBe(row.model);
        expect(fact.sources).toEqual([row.url]);
        expect(row.valueInput).toBe(prices[id]);
      }
    }
  });

  test(metric + " holds editorial drift in either language", () => {
    for (const locale of ["fr", "en"] as const) {
      const rows = editorial(dataset);
      const baseline = scan(connector).facts;
      for (const row of rows[locale].filter(r => Object.hasOwn(prices, r.id))) {
        if (locale === "fr") row.kind = "changed";
        else row.valueInput = null;
      }
      const { facts, holds } = scan(connector, rows);
      expect(facts).toEqual([]);
      for (const { key } of baseline) expect(holds).toContainEqual({ key, reason: "EDITORIAL_MISMATCH" });
    }
  });
}

test("changed plans, currencies, tax and billing terms cannot supply a price", () => {
  const rows = editorial(dataset);
  for (const [id, from, to] of [
    ["coding-02", "max_5x_monthly", "max_5x_annual"],
    ["coding-03", "max_20x_monthly", "max_20x_annual"],
    ["coding-14", "Standard seat", "Other seat"],
    ["coding-11", "$19/mo. per user", "$19/mo. per team"],
    ["coding-18", "$80/month", "$80/seat/month"],
    ["coding-36", "$8/mo", "€8/mo"],
    ["coding-36", "$8/mo", "$8/yr"],
    ["coding-37", "per seat/mo", "per seat/yr"],
    ["coding-37", "Prices exclude tax.", "Prices include tax."],
    ["coding-38", "$0/month", "Free"],
    ["coding-39", "Per seat per month billed annually.", "Per seat per month billed monthly."],
  ]) {
    const url = rows.fr.find(r => r.id === id)!.url;
    const connector = connectors.find(c => Object.hasOwn(expected[c.metric], id))!;
    const holds: string[] = [];
    const facts = connector.extract({
      rows, hold: key => holds.push(key),
      read(source) {
        const { body } = archive(source);
        if (source !== url) return body;
        // Mutate just one copy to exercise the duplicate table check.
        return to === "$8/yr" ? body.replace(from, to) : body.replaceAll(from, to);
      },
    });
    expect(holds).toContain(id);
    expect(facts.some(f => f.key === id)).toBeFalse();
  }
});

test("staged coding measures replay in memory with pinned proofs", () => {
  const state = { groups: new Map(), prior: [], inputs: new Map() };
  const requests = connectors.flatMap(({ metric }) => Object.keys(expected[metric])
    .map(key => ({ v: 2 as const, dataset, metric, key, expected: null })));
  const { raw, decisions } = plan(state, requests);
  expect(decisions.every(d => d.status === "ADD")).toBeTrue();
  replayObservation(state, hash(raw!), raw!, true);
  expect(state.groups.size).toBe(2);
});
