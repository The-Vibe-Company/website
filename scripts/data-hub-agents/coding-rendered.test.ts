import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { annualPrice, extract, jetbrains, leaderboard, terminal } from "./citation-rules/coding-agents/rendered";
import { replayCoding } from "./citation-rules/coding-agents/replay";
import { freePrice, products, taxedAnnual, yearlyPrices } from "./citation-rules/coding-agents/subscriptions";

function fixture(name: string) {
  return readFileSync(join(import.meta.dir, "citation-rules/coding-agents", name), "utf8");
}

test("pinned captures match both editorial versions, including figures, models and benchmark labels", () => {
  expect(replayCoding()).toEqual(["coding-23", "coding-24", "coding-25", "coding-26", "coding-12", "coding-13", "coding-40"]);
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
  test(rule.id + " uses the annual personal price in each market", () => {
    const product = products[rule.id];
    expect(yearlyPrices(rule)).toEqual({ fr: product.value, en: rule.value });
    const text = fixture(rule.id + "-fr.txt");
    const name = "JetBrains " + rule.plan;
    for (const token of [product.code, name, "taxed_prices", '"20"']) {
      expect(() => taxedAnnual(text.replace(token, "changed"), product.code, name)).toThrow();
    }
    const html = extract(rule);
    for (const text of [rule.plan, "$", "per user", "per year"]) {
      expect(() => annualPrice(html.replace(text, "changed"), rule.plan)).toThrow();
    }
  });
}

for (const locale of ["fr", "en"] as const) {
  test("only a literal Free zero qualifies without tax in " + locale, () => {
    const html = fixture("coding-40-" + locale + ".html");
    expect(freePrice(html, locale)).toBe(0);
    for (const token of ["Free", "0", locale === "fr" ? "€" : "$", locale === "fr" ? "mois" : "month"]) {
      expect(() => freePrice(html.replaceAll(token, "1"), locale)).toThrow();
    }
  });
}
