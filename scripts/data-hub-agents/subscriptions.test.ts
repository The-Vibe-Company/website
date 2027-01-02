import { expect, test } from "bun:test";
import { scan, type Rows } from "./connector";
import fixture from "./fixtures/subscriptions.json";
import { registry } from "./observations";
import { connectors, subscriptionCapture } from "./subscriptions";

// Pin both editorial extracts and the original source bytes across future refreshes.
function run(index: number, edit = (html: string) => html, rows = structuredClone(fixture.rows)) {
  const connector = connectors[index];
  expect(registry.get(connector.metric)).toBe(connector);
  return scan({
    ...connector,
    extract(ctx) {
      return connector.extract({ ...ctx, read: (url, market) => edit(ctx.read(url, market)) });
    },
  }, rows as Rows, fixture.proofs);
}

test("individual plans bind both currencies, tax and first tier to the same editorial ID", () => {
  const { facts, holds } = run(0);
  expect(holds).toEqual([]);
  expect(facts.map(f => f.key)).toEqual([
    "prix-21", "prix-22", "prix-23", "prix-27", "prix-28", "prix-29", "prix-30", "prix-38",
  ]);
  for (const fact of facts) {
    const row = (l: "fr" | "en") => fixture.rows[l].find(r => r.id === fact.key)!;
    expect(fact.related).toEqual([fact.key]);
    expect(fact.value).toEqual({
      fr: { currency: "EUR", tax: row("fr").model.startsWith("Mistral") ? "ht" : "ttc", value: row("fr").valueInput },
      en: { currency: "USD", value: row("en").valueInput },
    });
    expect(subscriptionCapture(fact.sources[0])).toEqual({ requireCountry: "FR", requireCurrency: "EUR" });
  }
});

test("Team uses the vendor base price, Standard seat lacks an explicit French tax basis", () => {
  const { facts, holds } = run(1);
  expect(holds).toEqual([{ key: "prix-31", reason: "UNSPECIFIED_FR_TAX" }]);
  expect(facts).toHaveLength(1);
  expect(facts[0]).toMatchObject({ key: "prix-34", value: {
    fr: { currency: "EUR", tax: "ht", value: 24.99 }, en: { currency: "USD", value: 24.99 },
  } });
  expect(run(1, s => s.replaceAll("priceEur&quot;:24.99", "priceEur&quot;:25")).facts).toEqual([]);
});

test("Pro is the annual equivalent, never Max or promotional credits", () => {
  expect(run(2).facts).toMatchObject([{ key: "prix-39", value: 17, name: ["Perplexity Pro", "Perplexity Pro"] }]);
  for (const edit of [
    (s: string) => s.replaceAll("facturation annuelle", "facturation mensuelle"),
    (s: string) => s.replaceAll("17&nbsp;$US", "17&nbsp;€"),
    (s: string) => s.replaceAll("Obtenir Pro", "Obtenir Max"),
    () => "<title>Perplexity Pro</title>",
  ]) expect(run(2, edit).facts).toEqual([]);
});

test("changed language, offer or source cannot borrow another plan's evidence", () => {
  const rows = structuredClone(fixture.rows);
  rows.en.find(r => r.id === "prix-21")!.valueInput++;
  rows.fr.find(r => r.id === "prix-22")!.url = rows.fr[2].url;
  rows.en.push(rows.en.find(r => r.id === "prix-23")!);
  const { holds } = run(0, s => s.replaceAll("21,99", "22,99"), rows);
  expect(holds.map(h => h.key)).toEqual(["prix-21", "prix-22", "prix-23", "prix-28"]);
  expect(run(0, s => s.replaceAll("EUR/mois", "USD/mois")).holds.map(h => h.key))
    .toContain("prix-27");
  expect(run(0, s => s.replaceAll('rel="canonical"', 'rel="other"')).facts).toEqual([]);
});

test("legacy euro pages without French capture provenance cannot qualify", () => {
  const url = "https://openai.com/fr-FR/business/pricing/";
  const result = scan({
    ...connectors[0], extract(ctx) {
      expect(ctx.read(url)).toContain("Licence Standard");
      expect(() => ctx.read(url, "FR")).toThrow("EXPECTED_FR_EUR_CAPTURE");
      return [];
    },
  }, fixture.rows as Rows, fixture.proofs);
  expect(result.facts).toEqual([]);
});

test("the extracted monthly Pro 100 table must have one matching row and a euro heading", async () => {
  const table = await Bun.file(import.meta.dir + "/fixtures/chatgpt-pro-fr.html").text();
  const pro = (extract: string) => run(0, html =>
    html.includes('href="https://help.openai.com/fr-fr/articles/9793128-about-chatgpt-pro-tiers"')
      ? extract : html).facts.find(f => f.key === "prix-23");
  expect(pro(table)?.value).toMatchObject({ fr: { value: 103 }, en: { value: 100 } });
  expect(pro(table.replace("Pro 200", "Pro 100"))).toBeUndefined();
  expect(pro(table.replace("EUR", "USD"))).toBeUndefined();
});
