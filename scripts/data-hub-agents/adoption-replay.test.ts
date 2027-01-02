import { expect, test } from "bun:test";
import { adoptionCitations, locales, replayAdoption, rows, verifyEditorial } from "./adoption-replay";
import { keyPattern } from "../../src/lib/observations";
import { verifyCitationRules } from "./citations";

test("covers all 32 bilingual rows and keeps the Eurostat conflicts out of staged cells", () => {
  const { coverage, stagedEurostat, heldEurostat } = replayAdoption();
  expect(coverage.map(({ id }) => id).sort())
    .toEqual(Array.from({ length: 32 }, (_, i) => "adopt-" + String(i + 1).padStart(2, "0")));
  expect(coverage.filter(row => row.locales.some(row => row.status === "blocked")).map(row => row.id))
    .toEqual(["adopt-01", "adopt-04", "adopt-12", "adopt-15", "adopt-18"]);
  expect(heldEurostat.map(cell => [cell.coordinate, cell.value]).sort())
    .toEqual([["EU27_2020.2025.ANY.GE10", 19.9], ["EU27_2020.2026.TM.GE10", 20.7]]);
  const { facts } = stagedEurostat.measure;
  expect(new Set(facts.map(fact => fact.key)).size).toBe(facts.length);
  expect(facts.every(fact => keyPattern.test(fact.key) && fact.name.length === 2 &&
    fact.sources.every(url => Object.hasOwn(stagedEurostat.proofs, url)))).toBe(true);
  expect(facts.find(cell => cell.key === "eu27_2020.2026.any.ge10")).toMatchObject({
    value: 32.5, related: ["adopt-01", "adopt-02"],
  });
  for (const hold of heldEurostat) expect(facts.some(fact => fact.key === hold.key)).toBe(false);
});

test("citation replay rejects changed values, wrong archive source and tampered checksums", () => {
  const { rule } = adoptionCitations[0];
  expect(verifyCitationRules([rule])).toBe(1);
  expect(() => verifyCitationRules([{ ...rule, value: 21 }])).toThrow("extracted value mismatch");
  expect(() => verifyCitationRules([{ ...rule, sha256: "0".repeat(64) }])).toThrow("fixture checksum");
  expect(() => verifyCitationRules([{ ...rule, archive: { ...rule.archive, digest: "0".repeat(64) } }]))
    .toThrow("INVALID_CAPTURE");
  const wrongSource = adoptionCitations.find(item => item.id === "adopt-07")!.rule.sourceUrl;
  expect(() => verifyCitationRules([{ ...rule, sourceUrl: wrongSource }])).toThrow("INVALID_CAPTURE");
});

for (const locale of locales) {
  test(`rejects ${locale} editorial drift in the OpenAI headline, prior value, unit and URL`, () => {
    const id = "adopt-31";
    const row = rows[locale].find(row => row.id === id)!;
    const bindings = adoptionCitations.flatMap(item => item.id === id && item.binding ? [item.binding] : []);
    expect(() => verifyEditorial(id, row, locale, bindings)).not.toThrow();
    expect(() => verifyEditorial(id, { ...row, valueInput: 75 }, locale, bindings)).toThrow("editorial value");
    expect(() => verifyEditorial(id, { ...row, valueOutput: 76 }, locale, bindings)).toThrow("editorial value");
    const note = row.note.replace(/Six mois|Six months/, locale === "fr" ? "Trois mois" : "Three months");
    expect(() => verifyEditorial(id, { ...row, note }, locale, bindings)).toThrow("editorial time");
    expect(() => verifyEditorial(id, { ...row, unit: "%" }, locale, bindings)).toThrow("unit");
    expect(() => verifyEditorial(id, { ...row, url: "https://openai.com/" }, locale, bindings)).toThrow("source URL");
  });
}

test("all 15 editorial citation rows have pinned extracts", () => {
  const citationIds = new Set<string>(adoptionCitations.map(({ id }) => id));
  for (const n of ["06", "07", "11", "12", "17", "18", "19", "20", "26", "27", "28", "29", "30", "31", "32"]) {
    expect(citationIds.has("adopt-" + n)).toBe(true);
  }
});

for (const locale of locales) {
  test(`rejects ${locale} adopt-20 labels that omit information search tools`, () => {
    const id = "adopt-20";
    const row = rows[locale].find(row => row.id === id)!;
    const bindings = adoptionCitations.flatMap(item => item.id === id && item.binding ? [item.binding] : []);
    const label = row.label.replace(/ ou outils de recherche d'informations| or information search tools/, "");
    expect(() => verifyEditorial(id, { ...row, label }, locale, bindings)).toThrow("editorial label scope");
  });
}

test("rejects the French adopt-30 figure without its approximate qualifier", () => {
  const id = "adopt-30";
  const row = rows.fr.find(row => row.id === id)!;
  const bindings = adoptionCitations.flatMap(item => item.id === id && item.binding ? [item.binding] : []);
  const figure = row.figure.replace(/^près de /, "+");
  expect(() => verifyEditorial(id, { ...row, figure }, "fr", bindings)).toThrow("missing approximate qualifier");
});
