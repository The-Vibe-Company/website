import { expect, test } from "bun:test";
import en from "../../content/data/coding-agents/en.json";
import fr from "../../content/data/coding-agents/fr.json";
import { annualPrice, extract, jetbrains, leaderboard, terminal } from "./citation-rules/coding-agents/rendered";

const pages = { fr, en };

test("Terminal-Bench 4.1 matches both editorial models, labels, margins and precise scores", () => {
  const scores = leaderboard(extract(terminal));
  expect(scores.map(s => s.id)).toEqual(["coding-23", "coding-24", "coding-25", "coding-26"]);
  for (const locale of ["fr", "en"] as const) {
    const rows = pages[locale].chapters.flatMap(c => c.stats);
    for (const score of scores) {
      expect(rows.filter(r => r.id === score.id)).toEqual([expect.objectContaining({
        ...score[locale], model: score.model, kind: "benchmark", url: terminal.url,
        unit: "% de résolution", valueInput: score.valueInput, valueOutput: null,
      })]);
    }
  }
});

test("reject changed leaderboard identity or uncertainty even with the same score", () => {
  const html = extract(terminal);
  for (const text of [">4.1<", ">TABLE<", "RESOLUTION RATE", ">1</span>", "Copilot Fusion",
    "models/opus-5-6", "Claude Code", "± 2.1%"]) {
    expect(() => leaderboard(html.replace(text, "changed"))).toThrow();
  }
});

test("reject drift in either pin, the extract, or the browser destination", () => {
  for (const key of ["digest", "capturedAt", "sha256", "finalUrl"]) {
    expect(() => extract({ ...terminal, [key]: "changed" })).toThrow();
  }
});

for (const rule of jetbrains) {
  test(rule.id + " matches the US yearly price per user in English only", () => {
    const html = extract(rule);
    const value = annualPrice(html, rule.plan);
    expect(value).toBe(rule.value);
    const rows = en.chapters.flatMap(c => c.stats);
    expect(rows.filter(r => r.id === rule.id)).toEqual([expect.objectContaining({
      model: "JetBrains " + rule.plan, kind: "coding", url: rule.url,
      unit: "USD / an", valueInput: value, valueOutput: null, figure: `$${value} per user per year`,
    })]);
    for (const text of [rule.plan, "$", "per user", "per year"]) {
      expect(() => annualPrice(html.replace(text, "changed"), rule.plan)).toThrow();
    }
  });
}
