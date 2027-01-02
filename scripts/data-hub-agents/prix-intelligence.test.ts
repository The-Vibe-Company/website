import { expect, test } from "bun:test";
import { publishedRows, replayPrixIntelligence } from "./prix-intelligence";

test("replays all 19 price and intelligence observations and both frontiers in each language", () => {
  const results = replayPrixIntelligence();
  expect(results).toHaveLength(38);
  expect(results.filter(row => row.status === "blocked")).toEqual([]);
});

test("reports differences against both locales, including derived values and ordered lists", () => {
  const rows = publishedRows();
  rows.fr = rows.fr.map(row => row.id === "pareto-19" ? { ...row, valueInput: 1, valueOutput: 3, blendedPrice: 1.5 } : row);
  rows.en = rows.en.map(row => row.id === "pareto-06" ? { ...row, paretoFrontier: false, weaklyDominatedBy: [] } : row);

  const blocked = replayPrixIntelligence(rows).filter(row => row.status === "blocked");
  expect(blocked).toContainEqual({
    locale: "fr", id: "pareto-19", status: "blocked",
    problems: [
      "valueInput: replay 2, published 1",
      "valueOutput: replay 6, published 3",
      "blendedPrice: replay 3, published 1.5",
    ],
  });
  expect(blocked).toContainEqual({
    locale: "en", id: "pareto-06", status: "blocked",
    problems: [
      'weaklyDominatedBy: replay ["Grok 5 (beta)"], published []',
      "paretoFrontier: replay true, published false",
    ],
  });
  expect(blocked).toHaveLength(2);
});

test("requires evidence for the full frontier and keeps the other locale independent", () => {
  const rows = publishedRows();
  rows.fr = rows.fr.map(row => row.id === "pareto-10" ? { ...row, intelligenceUrl: "https://artificialanalysis.ai/models/other" } : row);
  const blocked = replayPrixIntelligence(rows).filter(row => row.status === "blocked");
  expect(blocked).toHaveLength(19);
  expect(blocked.every(row => row.locale === "fr" &&
    row.problems.includes("Full Pareto replay requires evidence for pareto-10"))).toBe(true);
  expect(blocked.find(row => row.id === "pareto-10")?.problems).toContain("index: Artificial Analysis URL differs from the pin");
});

test("reports a missing or repeated row without losing the other locale's replay", () => {
  const rows = publishedRows();
  rows.en = rows.en.map(row => row.id === "pareto-10" ? { ...row, id: "pareto-11" } : row);
  const results = replayPrixIntelligence(rows);
  expect(results.filter(row => row.locale === "fr" && row.status === "replayed")).toHaveLength(19);
  expect(results.filter(row => row.locale === "en" && row.status === "blocked")).toHaveLength(19);
  expect(results.find(row => row.locale === "en" && row.id === "pareto-10")?.problems)
    .toEqual(["Row coverage differs from replay rules: pareto-10, pareto-11"]);
});
