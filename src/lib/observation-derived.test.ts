import { expect, test } from "bun:test";
import pricesFr from "../../content/data/prix-intelligence-ia/fr.json";
import pricesEn from "../../content/data/prix-intelligence-ia/en.json";
import releases from "../../content/data/sorties-modeles-ia/fr.json";
import sovereign from "../../content/data/ia-souveraine/fr.json";
import type { Fact } from "./observations";
import {
  blendedCost,
  blendedCostFromFacts,
  gapInDays,
  paretoFrontier,
  sum,
  sumFacts,
  weaklyDominatedBy,
  weaklyDominates,
} from "./observation-derived";

const input: Fact = {
  key: "input", name: ["Entrée", "Input"], value: 0.15,
  sources: ["https://example.org/z", "https://example.org/a"],
};
const output: Fact = {
  key: "completion", name: ["Sortie", "Output"], value: 0.6,
  sources: ["https://example.org/b", "https://example.org/a"],
};

test("blended cost uses three input tokens and one output token, rounded like the connector", () => {
  expect(blendedCost(0, 0)).toBe(0);
  expect(blendedCost(Number.MAX_VALUE, Number.MAX_VALUE)).toBe(Number.MAX_VALUE);
  expect(blendedCost(4, 20)).toBe(8);
  expect(blendedCost(0, 0.123456789)).toBe(0.0308642);
  expect(blendedCost(0.15, 0.6)).toBe(0.2625);
});

test("fact derivations sort and deduplicate evidence without discarding repeated operands", () => {
  const provenance = {
    dependencyKeys: ["completion", "input"],
    sources: ["https://example.org/a", "https://example.org/b", "https://example.org/z"],
  };
  const original = structuredClone([input, output]);
  expect(blendedCostFromFacts(input, output)).toEqual({ value: 0.2625, ...provenance });
  expect(sumFacts([output, input, input])).toEqual({ value: 0.9, ...provenance });
  expect(sumFacts([])).toEqual({ value: 0, sources: [], dependencyKeys: [] });
  expect([input, output]).toEqual(original);
});

for (const [locale, prices] of [["fr", pricesFr], ["en", pricesEn]] as const) {
  test(locale + " reproduces every published cost, ordered dominance list and frontier flag", () => {
    const models = prices.chapters.map((chapter) => chapter.stats).flat();
    expect(models.length).toBeGreaterThan(0);
    const frontier = paretoFrontier(models);
    for (const model of models) {
      expect(blendedCost(model.valueInput, model.valueOutput), model.id).toBe(model.blendedPrice);
      expect(weaklyDominatedBy(model, models), model.id).toEqual(model.weaklyDominatedBy);
      expect(frontier.includes(model), model.id).toBe(model.paretoFrontierWeak);
    }
    expect(frontier).toEqual(models.filter(m => m.paretoFrontierWeak).sort((a, b) => a.blendedPrice - b.blendedPrice));
  });
}

const point = { id: "a", model: "A", blendedPrice: 2, intelligenceIndex: 60 };
test("one strictly better axis suffices, equal points and tradeoffs survive", () => {
  const equal = { ...point, id: "b", model: "B" };
  const cheaper = { ...point, id: "c", model: "C", blendedPrice: 1 };
  const better = { ...point, id: "d", model: "D", intelligenceIndex: 61 };
  expect(weaklyDominates(point, point)).toBeFalse();
  expect(weaklyDominates(point, equal)).toBeFalse();
  expect(weaklyDominates(cheaper, point)).toBeTrue();
  expect(weaklyDominates(better, point)).toBeTrue();
  expect(weaklyDominates(cheaper, better)).toBeFalse();
  const models = Object.freeze([better, equal, cheaper, point]);
  expect(weaklyDominatedBy(point, models)).toEqual(["C", "D"]);
  expect(paretoFrontier(models)).toEqual([cheaper, better]);
  expect(paretoFrontier([equal, point])).toEqual([point, equal]);
  expect(paretoFrontier([])).toEqual([]);
});

test("all seven release intervals in rel-27 through rel-30 match the published day counts", () => {
  const rows = releases.chapters.map(c => c.stats).flat();
  const cases = [
    ["rel-27", "2026-11-17", "2026-12-11", "2026-09-29", "2026-11-17"],
    ["rel-28", "2025-11-18", "2026-11-18", "2026-10-28", "2026-11-18"],
    ["rel-29", "2026-07-24", "2026-12-21", "2025-05-22", "2026-07-24"],
    ["rel-30", "2026-10-06", "2026-12-17"],
  ];
  for (const [id, start, end, otherStart, otherEnd] of cases) {
    const row = rows.find(r => r.id === id)!;
    expect(gapInDays(start, end), id).toBe(row.valueInput);
    expect(otherStart ? gapInDays(otherStart, otherEnd) : null, id).toBe(row.valueOutput);
  }
});

test("UTC calendar arithmetic handles leap centuries, DST boundaries and reverse order", () => {
  expect(gapInDays("2000-02-28", "2000-03-01")).toBe(2);
  expect(gapInDays("1900-02-28", "1900-03-01")).toBe(1);
  expect(gapInDays("2024-02-29", "2024-02-29")).toBe(0);
  expect(gapInDays("2026-03-28", "2026-03-30")).toBe(2);
  expect(gapInDays("2026-10-26", "2026-10-24")).toBe(-2);
  for (const date of ["", "2026-02-30", "1900-02-29", "2026-13-01", "2026-1-01", "2026-01-01T00:00:00Z"]) {
    expect(() => gapInDays(date, "2026-01-01")).toThrow();
    expect(() => gapInDays("2026-01-01", date)).toThrow();
  }
});

test("decimal sums reproduce souv-05 and souv-15 and preserve small terms across cancellation", () => {
  const rows = sovereign.chapters.map(c => c.stats).flat();
  const sites = rows.find(r => r.id === "souv-05")!;
  expect(sum([sites.valueInput, sites.valueOutput!])).toBe(32);
  const projects = [10, 8.5, 6.4, 2.3];
  expect(sum(projects)).toBe(27.2);
  expect(sum(projects)).toBe(rows.find(r => r.id === "souv-15")!.valueInput);
  expect(sum([0.1, 0.2])).toBe(0.3);
  expect(sum([1e25, -1e-9, -1e25])).toBe(-1e-9);
  expect(sum([-1e25, 1e25, -1e-9])).toBe(-1e-9);
  expect(sum([])).toBe(0);
});

test("invalid prices, scores, facts and non-finite totals fail explicitly", () => {
  for (const value of [NaN, Infinity, -Infinity, -1]) {
    expect(() => blendedCost(value, 1)).toThrow();
    expect(() => blendedCost(1, value)).toThrow();
    expect(() => paretoFrontier([{ ...point, blendedPrice: value }])).toThrow();
    if (!Number.isFinite(value)) {
      expect(() => weaklyDominatedBy({ ...point, intelligenceIndex: value }, [])).toThrow();
      expect(() => sum([1, value])).toThrow();
    }
  }
  for (const value of [NaN, "MIT", ["a", "b"], null]) {
    const fact = { ...input, value } as Fact;
    expect(() => sumFacts([fact])).toThrow();
    expect(() => blendedCostFromFacts(input, fact)).toThrow();
  }
  expect(() => sum([Number.MAX_VALUE, Number.MAX_VALUE])).toThrow();
});
