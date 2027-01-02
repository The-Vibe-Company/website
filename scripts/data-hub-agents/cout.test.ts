import { expect, test } from "bun:test";
import { replayCitationRules, verifyCitationRules, type CitationRule } from "./citations";
import { scan } from "./connector";
import { connectors } from "./studies";
import { coutRules } from "./citation-rules/cout-projet-ia";
import fr from "../../content/data/cout-projet-ia/fr.json";
import en from "../../content/data/cout-projet-ia/en.json";

type Figure = { id: string; url: string; figure: string; valueInput: number; valueOutput: number | null };
const rows = {
  fr: fr.chapters.flatMap<Figure>(chapter => chapter.stats),
  en: en.chapters.flatMap<Figure>(chapter => chapter.stats),
};
const blockedRows = [
  "cout-02", "cout-03", "cout-08", "cout-16", "cout-17",
  "cout-18", "cout-20", "cout-21", "cout-24",
];
const manualRows = ["cout-19", "cout-31"];

for (const locale of ["fr", "en"] as const) {
  test(`cout citation rules cover every figure value in ${locale}`, () => {
    expect(rows[locale]).toHaveLength(31);
    expect(verifyCitationRules(coutRules)).toBe(coutRules.length);

    const covered = new Set(coutRules.flatMap(rule => rule.figureIds));
    expect([...covered].sort()).toEqual(
      rows[locale].map(row => row.id).filter(id => !blockedRows.includes(id) && !manualRows.includes(id)).sort(),
    );

    const numberPattern = locale === "fr"
      ? /\d+(?:[ \u00a0\u202f]\d{3})*(?:,\d+)?/g
      : /\d+(?:,\d{3})*(?:\.\d+)?/g;
    for (const row of rows[locale].filter(row => covered.has(row.id))) {
      const selection = coutRules.filter(rule => rule.figureIds.includes(row.id));
      for (const rule of selection) {
        expect(rule.dataset).toBe("cout-projet-ia");
        expect(rule.sourceUrl).toBe(row.url);
      }
      // The inference prices both include "per million tokens" in their extractors.
      const figure = row.figure.replace(/ \/ 1M tokens(?=\)$)/, "");
      const displayed = (figure.match(numberPattern) ?? []).map(amount => Number(
        locale === "fr" ? amount.replace(/[ \u00a0\u202f]/g, "").replace(",", ".") : amount.replaceAll(",", ""),
      ));
      expect(selection.map(rule => Number(String(rule.value).replace(/[ ,]/g, "")))).toEqual(displayed);
    }
  });
}

test("Gartner observation cells match the current editorial fields in both locales", () => {
  const connector = connectors.find(connector => connector.metric === "gartner.ai_spending")!;
  const { facts, holds } = scan(connector);
  expect(holds).toEqual([]);
  const gartnerRows = ["cout-01", "cout-09", "cout-10", "cout-11", "cout-12", "cout-13", "cout-14"];
  for (const id of gartnerRows) {
    for (const locale of ["fr", "en"] as const) {
      const row = rows[locale].find(row => row.id === id)!;
      for (const [year, value] of [[2026, row.valueInput], [2027, row.valueOutput]]) {
        expect(facts.filter(fact => fact.related?.includes(id) && fact.year === year &&
          (id !== "cout-14" || fact.key.startsWith("cybersecurity.")))).toEqual([
          expect.objectContaining({ value, sources: [row.url] }),
        ]);
      }
    }
  }
});

test("cout citations reject drift and nested fixture paths", () => {
  const grant = coutRules.find(rule => rule.id === "cout-07-grant")!;
  expect(() => verifyCitationRules([{ ...grant, value: 50 }])).toThrow("extracted value mismatch");
  expect(() => verifyCitationRules([{ ...grant, fixturePath: "cout-projet-ia/nested/cout07.html" }]))
    .toThrow("invalid fixture path");
});

// Exercise replay with an existing pinned extract and a test-only rule.
const wordsRule = {
  id: "words-test",
  dataset: "cout-projet-ia",
  metric: "test.months",
  key: "months",
  figureIds: ["test-months"],
  sourceUrl: "https://openai.com/business/guides-and-resources/the-state-of-enterprise-ai-2025-report/",
  archive: {
    digest: "187ff5242190ce8756d12810ce98eed57375edf47101b0c91510cf70b49a1174",
    capturedAt: "2027-01-01T12:47:18.056705Z",
  },
  fixturePath: "adopt-29-3.html",
  sha256: "59d5ad76b74d7227ebf5670f30aadba5fae3d250a78fc2359288dd5a08abf4bd",
  extractor: /past (six) months/,
  value: 6,
  sourceTextNormalization: {
    source_text: "six",
    normalized_value: 6,
    rule: "words-to-number:six=6",
  },
} satisfies CitationRule;

test("cout citations replay and report an exact words-to-number mapping", () => {
  expect(replayCitationRules([wordsRule])).toEqual([{
    id: wordsRule.id,
    value: 6,
    source_text: "six",
    normalized_value: 6,
    rule: "words-to-number:six=6",
  }]);
});

test("cout citations reject a different archived word even when both words are listed", () => {
  expect(() => replayCitationRules([{
    ...wordsRule,
    value: 2,
    sourceTextNormalization: { source_text: "two", normalized_value: 2, rule: "words-to-number:two=2" },
  }])).toThrow("extracted value mismatch");
});

test("cout citations reject exact extraction of an unlisted phrase", () => {
  expect(() => replayCitationRules([{
    ...wordsRule,
    extractor: /the (past six) months/,
    sourceTextNormalization: { ...wordsRule.sourceTextNormalization, source_text: "past six", rule: "words-to-number:past six=6" },
  }])).toThrow("invalid source text normalization rule");
});

test("cout citations reject mismatches in either declared normalized value", () => {
  expect(() => replayCitationRules([{ ...wordsRule, value: 7 }])).toThrow("normalized value mismatch");
  expect(() => replayCitationRules([{
    ...wordsRule,
    sourceTextNormalization: { ...wordsRule.sourceTextNormalization, normalized_value: 7 },
  }])).toThrow("normalized value mismatch");
});

test("cout citations preserve archive case even with a case-insensitive extractor", () => {
  const rule = { ...wordsRule, extractor: /past (SIX) months/i };
  expect(replayCitationRules([rule])[0].source_text).toBe("six");
  expect(() => replayCitationRules([{
    ...rule,
    sourceTextNormalization: { ...wordsRule.sourceTextNormalization, source_text: "Six" },
  }])).toThrow("extracted value mismatch");
});

test("word normalization is restricted to cout-projet-ia", () => {
  expect(() => replayCitationRules([{ ...wordsRule, dataset: "adoption-ia-entreprise" }]))
    .toThrow("source text normalization is unavailable");
});
