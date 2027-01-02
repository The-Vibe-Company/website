import { expect, test } from "bun:test";
import { verifyCitationRules } from "./citations";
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
  "cout-18", "cout-19", "cout-20", "cout-21", "cout-24", "cout-31",
];

for (const locale of ["fr", "en"] as const) {
  test(`cout citation rules cover every figure value in ${locale}`, () => {
    expect(rows[locale]).toHaveLength(31);
    expect(verifyCitationRules(coutRules)).toBe(coutRules.length);

    const covered = new Set(coutRules.flatMap(rule => rule.figureIds));
    expect([...covered].sort()).toEqual(
      rows[locale].map(row => row.id).filter(id => !blockedRows.includes(id)).sort(),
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
