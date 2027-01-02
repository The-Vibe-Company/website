import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hash } from "../../src/lib/enterprise-series-store";
import { archive } from "./connector";
import { adoptionCitations, locales, replayAdoption, rows, verifyEditorial } from "./adoption-replay";
import { keyPattern } from "../../src/lib/observations";
import { verifyCitationRules } from "./citations";

test("covers all 32 bilingual rows and keeps the Eurostat conflicts out of staged cells", () => {
  const { coverage, stagedEurostat, heldEurostat } = replayAdoption();
  expect(coverage.map(({ id }) => id).sort())
    .toEqual(Array.from({ length: 32 }, (_, i) => "adopt-" + String(i + 1).padStart(2, "0")));
  expect(coverage.flatMap(row => row.locales.filter(({ status }) => status !== "replayed"))).toEqual([]);
  expect(heldEurostat.map(cell => [cell.coordinate, cell.value, cell.flag]).sort())
    .toEqual([
      ["EU27_2020.2025.ANY.GE10", 19.9, ""],
      ["EU27_2020.2025.TM.GE10", 11.8, ""],
      ["EU27_2020.2026.TM.GE10", 20.7, ""],
      ["NL.2025.ANY.GE10", 33.2, "b"],
    ]);
  const { facts } = stagedEurostat.measure;
  expect(new Set(facts.map(fact => fact.key)).size).toBe(facts.length);
  expect(facts.every(fact => keyPattern.test(fact.key) && fact.name.length === 2 &&
    fact.sources.every(url => Object.hasOwn(stagedEurostat.proofs, url)))).toBe(true);
  expect(facts.find(cell => cell.key === "eu27_2020.2026.any.ge10")).toMatchObject({
    value: 32.5, related: ["adopt-01", "adopt-02"],
  });
  for (const hold of heldEurostat) expect(facts.some(fact => fact.key === hold.key)).toBe(false);
});

for (const id of ["adopt-12", "adopt-18"]) {
  test(`${id} replays the pinned redirect through the shared verifier in both locales`, () => {
    const rules = adoptionCitations.filter(item => item.id === id).map(item => item.rule);
    expect(rules.length).toBeGreaterThan(0);
    expect(verifyCitationRules(rules)).toBe(rules.length);
    expect(replayAdoption().coverage.find(row => row.id === id)?.locales.map(({ locale, status }) => [locale, status]))
      .toEqual([["fr", "replayed"], ["en", "replayed"]]);
  });

  test(`${id} rejects other redirect destinations and captures`, () => {
    const { sourceUrl, archive: proof } = adoptionCitations.find(item => item.id === id)!.rule;
    expect(() => archive(sourceUrl)).toThrow("UNEXPECTED_REDIRECT");

    const cwd = process.cwd();
    const dir = join("data-archive/sources", hash(sourceUrl));
    const meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8"));
    const root = mkdtempSync(join(tmpdir(), "adoption-redirect-"));
    try {
      mkdirSync(join(root, dir), { recursive: true });
      process.chdir(root);
      const save = (changes: object) => writeFileSync(join(dir, "meta.json"), JSON.stringify({ ...meta, ...changes }));
      save({ final_url: "https://example.com/other-destination" });
      expect(() => archive(sourceUrl, proof)).toThrow("UNEXPECTED_REDIRECT");
      const digest = "0".repeat(64);
      save({ content_sha256: digest });
      expect(() => archive(sourceUrl, { ...proof, digest })).toThrow("UNEXPECTED_REDIRECT");
      const capturedAt = "2027-01-02T12:00:00Z";
      save({ captured_at: capturedAt });
      expect(() => archive(sourceUrl, { ...proof, capturedAt })).toThrow("UNEXPECTED_REDIRECT");
    } finally {
      process.chdir(cwd);
      rmSync(root, { recursive: true, force: true });
    }
  });
}

test("stages the four disputed observations from the pinned press release", () => {
  const { stagedPressRelease } = replayAdoption();
  const url = "https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20261215-2";
  expect(stagedPressRelease.proofs[url].digest)
    .toBe("8474e0cc21ce3998970f8ffcfdb1b4935252f2b1f72121b6614e00703f6e6483");
  expect(stagedPressRelease.changes.map(({ unit, facts }) => ({
    unit: unit[1],
    facts: facts.map(fact => [fact.related, fact.value, fact.sources]),
  }))).toEqual([
    { unit: "%", facts: [[["adopt-01"], 20, [url]], [["adopt-15"], 20.8, [url]]] },
    { unit: "percentage points", facts: [[["adopt-04"], 25.5, [url]], [["adopt-15"], 9, [url]]] },
  ]);
});

for (const [id, fixture, frText, enText] of [
  ["adopt-01", "adopt-01-1.html", "20,0", "20.0"],
  ["adopt-04", "adopt-04-1.html", "25,5", "25.5"],
  ["adopt-15", "adopt-15-1.html", "20,8", "20.8"],
  ["adopt-15", "adopt-15-2.html", "9,0", "9.0"],
]) {
  test(`${fixture} replays in FR and EN and rejects source and editorial drift`, () => {
    const { rule } = adoptionCitations.find(({ rule }) => rule.fixturePath === fixture)!;
    expect(verifyCitationRules([rule])).toBe(1);
    expect(() => verifyCitationRules([{ ...rule, value: "99.9" }])).toThrow("extracted value mismatch");
    expect(replayAdoption().coverage.find(row => row.id === id)?.locales.map(({ locale, status }) => [locale, status]))
      .toEqual([["fr", "replayed"], ["en", "replayed"]]);
    for (const [locale, text] of [["fr", frText], ["en", enText]] as const) {
      const row = rows[locale].find(row => row.id === id)!;
      const field = fixture === "adopt-15-1.html" ? "figure" : "note";
      const original = row[field];
      try {
        row[field] = original.replace(text, "99");
        expect(row[field]).not.toBe(original);
        expect(() => replayAdoption()).toThrow(id + ": editorial value");
        if (original.includes("+" + text)) {
          row[field] = original.replace("+" + text, "-" + text);
          expect(() => replayAdoption()).toThrow(id + ": editorial value");
        }
      } finally {
        row[field] = original;
      }
    }
  });
}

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
