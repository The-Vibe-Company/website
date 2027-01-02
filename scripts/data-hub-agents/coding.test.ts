import { expect, test } from "bun:test";
import { hash } from "../../src/lib/enterprise-series-store";
import { connectors } from "./coding";
import { archive, editorial, scan } from "./connector";
import { plan, registry, replayObservation } from "./observations";

const dataset = "coding-agents";
const expected: Record<string, Record<string, number>> = {
  "coding.swebench_pct": { "coding-27": 76.8, "coding-28": 72.7 },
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

const swebench = registry.get("coding.swebench_pct")!;

test("SWE-bench requires the exact split, entry and agent even when other scores tie", () => {
  const rows = editorial(dataset);
  const { body } = archive("https://www.swebench.com/");
  const entry = '"name": "Claude 4.5 Opus (high)"';
  for (const [from, to, key, reason] of [
    [entry, '"name": "Claude 4.5 Opus"', "coding-27", "MISSING_OR_CHANGED_TABLE"],
    ['"name": "Verified"', '"name": "Lite"', "coding-27", "MISSING_OR_CHANGED_TABLE"],
    ['"agent": "mini-SWE-agent"', '"agent": "Other"', "coding-27", "MISSING_OR_CHANGED_TABLE"],
    ['"resolved": 72.67', '"resolved": 72.6', "coding-28", "EDITORIAL_MISMATCH"],
  ]) {
    const holds: Record<string, string> = {};
    const facts = swebench.extract({
      rows, read: () => body.replaceAll(from, to), hold: (id, code) => { holds[id] = code; },
    });
    expect(holds[key]).toBe(reason);
    expect(facts.some(f => f.key === key)).toBeFalse();
  }
});

test("SWE-bench checks bilingual row identity and view", () => {
  for (const locale of ["fr", "en"] as const) {
    for (const field of ["model", "kind", "url", "unit", "label", "valueInput"] as const) {
      const rows = editorial(dataset);
      const row = rows[locale].find(r => r.id === "coding-27")!;
      if (field === "valueInput") row.valueInput = null;
      else if (field === "label") row.label = row.label.replace("Bash only", locale === "fr" ? "hors Bash only" : "excluding Bash only");
      else row[field] = "changed";
      const { facts, holds } = scan(swebench, rows);
      expect(holds).toEqual([{ key: row.id, reason: "EDITORIAL_MISMATCH" }]);
      expect(facts.map(f => f.key)).toEqual(["coding-28"]);
    }
  }
});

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
    const connector = connectors.find(c => Object.hasOwn(expected[c.metric] ?? {}, id))!;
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

const localized = { "coding-41": [8, 8], "coding-04": [23, 20], "coding-05": [103, 100] };
const chatGPT = registry.get("coding.subscription")!;
const learn = "https://learn.chatgpt.com/docs/pricing";

test("ChatGPT uses the cited prices, with Learn for all three Pro tiers and no assumed tax", () => {
  const rows = editorial(dataset);
  const { facts, holds } = scan(chatGPT, rows);
  expect(holds).toEqual(["coding-40", "coding-15"].map(key => ({ key, reason: "UNSPECIFIED_FR_TAX" })));
  expect(facts).toEqual(Object.entries(localized).map(([key, [eur, usd]]) => {
    const fr = rows.fr.find(r => r.id === key)!;
    const en = rows.en.find(r => r.id === key)!;
    return {
      key, related: [key], name: [fr.model, en.model], sources: [fr.url, key === "coding-05" ? learn : en.url],
      value: { fr: { currency: "EUR", tax: "ttc", value: eur }, en: { currency: "USD", value: usd } },
    };
  }));
});

test("ChatGPT checks both editorial versions before applying tax holds", () => {
  for (const locale of ["fr", "en"] as const) {
    const rows = editorial(dataset);
    const row = (id: string) => rows[locale].find(r => r.id === id)!;
    row("coding-40").model = "ChatGPT";
    row("coding-41").kind = "subscription";
    row("coding-04").url = learn;
    row("coding-05").figure = row("coding-05").figure.replace("500", "510").replace("229", "200");
    row("coding-15").unit = "USD / mois";
    const { facts, holds } = scan(chatGPT, rows);
    expect(facts).toEqual([]);
    expect(holds).toHaveLength(5);
    expect(holds.every(h => h.reason === "EDITORIAL_MISMATCH")).toBeTrue();
  }
});

test("ChatGPT cannot reuse TTC when the French tax marker changes or disappears", () => {
  const rows = editorial(dataset);
  for (const [id, replacement] of [["coding-41", " HT"], ["coding-04", ""], ["coding-05", " HT"]]) {
    const row = rows.fr.find(r => r.id === id)!;
    row.figure = row.figure.replace(" TTC", replacement);
  }
  const { facts, holds } = scan(chatGPT, rows);
  expect(facts).toEqual([]);
  for (const key of Object.keys(localized)) expect(holds).toContainEqual({ key, reason: "EDITORIAL_MISMATCH" });
});

test("ChatGPT requires unique rows and the exact numeric columns", () => {
  const rows = editorial(dataset);
  rows.en.push(rows.en.find(r => r.id === "coding-41")!);
  rows.fr.find(r => r.id === "coding-04")!.valueOutput = 0;
  rows.en.find(r => r.id === "coding-05")!.valueInput = 200;
  const { facts, holds } = scan(chatGPT, rows);
  expect(facts).toEqual([]);
  for (const key of Object.keys(localized)) expect(holds).toContainEqual({ key, reason: "EDITORIAL_MISMATCH" });
});

test("ChatGPT rejects missing or changed archive evidence including secondary amounts", () => {
  const rows = editorial(dataset);
  for (const [key, from, to, reason] of [
    ["coding-40", "Commencer gratuitement", "Other", "MISSING_OR_CHANGED_PLAN"],
    ["coding-41", "Get Go", "Get Other", "MISSING_OR_CHANGED_PLAN"],
    ["coding-04", "Get Plus", "Get Other", "MISSING_OR_CHANGED_PLAN"],
    ["coding-05", "Plans at $100, $200, or $500 USD per month", "", "MISSING_OR_CHANGED_PLAN"],
    ["coding-05", "$500 USD per month", "$200 USD per month", "EDITORIAL_MISMATCH"],
    ["coding-05", "229\u00a0€", "103\u00a0€", "EDITORIAL_MISMATCH"],
    ["coding-15", "billed monthly", "billed annually", "MISSING_OR_CHANGED_PLAN"],
    ["coding-15", "$25 per user per month", "$20 per user per month", "EDITORIAL_MISMATCH"],
  ]) {
    const holds: Record<string, string> = {};
    const facts = chatGPT.extract({
      rows, read: url => archive(url).body.replaceAll(from, to),
      hold: (id, code) => { holds[id] = code; },
    });
    expect(holds[key]).toBe(reason);
    expect(facts.some(f => f.key === key)).toBeFalse();
  }
});

test("staged coding measures replay in memory with pinned proofs", () => {
  const state = { groups: new Map(), prior: [], inputs: new Map() };
  const requests = connectors.flatMap(({ metric }) => Object.keys(expected[metric] ?? localized)
    .map(key => ({ v: 2 as const, dataset, metric, key, expected: null })));
  const { raw, decisions } = plan(state, requests);
  expect(decisions.every(d => d.status === "ADD")).toBeTrue();
  replayObservation(state, hash(raw!), raw!, true);
  expect(state.groups.size).toBe(4);
});
