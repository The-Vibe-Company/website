import { strict as assert } from "node:assert";
import en from "../../../../content/data/coding-agents/en.json";
import fr from "../../../../content/data/coding-agents/fr.json";
import { only } from "../../market";
import { extract, jetbrains, leaderboard, terminal } from "./rendered";
import { free, freeMonth, yearlyPrices } from "./subscriptions";

export function replayCoding() {
  const scores = leaderboard(extract(terminal));
  const plans = jetbrains.map(rule => ({ ...rule, prices: yearlyPrices(rule) }));
  for (const locale of ["fr", "en"] as const) {
    const rows = (locale === "fr" ? fr : en).chapters.flatMap(c => c.stats);
    function verify(id: string, expected: Record<string, unknown>) {
      const row = only(rows.filter(r => r.id === id));
      for (const [key, value] of Object.entries({ ...expected, valueOutput: null })) {
        assert.equal(Reflect.get(row, key), value, `${id} ${locale} ${key}`);
      }
    }
    for (const score of scores) {
      verify(score.id, {
        ...score[locale], model: score.model, kind: "benchmark", url: terminal.url,
        unit: "% de résolution", valueInput: score.valueInput,
      });
    }
    for (const plan of plans) {
      const value = plan.prices[locale];
      verify(plan.id, {
        model: "JetBrains " + plan.plan, kind: "coding", url: plan.url, valueInput: value,
        unit: locale === "fr" ? "EUR / an" : "USD / an",
        figure: locale === "fr" ? `${value} € TTC par utilisateur et par an` : `$${value} per user per year`,
      });
    }
    verify("coding-40", {
      model: locale === "fr" ? "ChatGPT Free (Codex inclus)" : "ChatGPT Free (includes Codex)",
      kind: "abonnement", url: free[locale].url, valueInput: freeMonth(locale),
      unit: locale === "fr" ? "EUR / mois" : "USD / mois",
      figure: locale === "fr" ? "0 € par mois" : "$0 per month",
    });
  }
  return [...scores.map(s => s.id), ...plans.map(p => p.id), "coding-40"];
}
