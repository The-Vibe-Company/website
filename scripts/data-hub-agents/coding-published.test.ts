import { expect, test } from "bun:test";
import en from "../../content/data/coding-agents/en.json";
import fr from "../../content/data/coding-agents/fr.json";
import { readObservations } from "../../src/lib/observation-store";
import { isMoney } from "../../src/lib/observations";

const published = readObservations()!;
const metrics = {
  "coding.swebench_pct": ["27", "28"],
  "coding.subscription": ["41", "04", "05"],
  "coding.subscription_usd": ["02", "03", "11", "18", "36", "38"],
  "coding.seat_usd": ["14", "37", "39"],
};

for (const [metric, keys] of Object.entries(metrics)) {
  for (const key of keys) {
    const id = "coding-" + key;
    test(`${metric} links ${id} to the displayed FR and EN values`, () => {
      const group = published.groups.get(metric)!;
      expect(group.dataset).toBe("coding-agents");
      const fact = group.rows.get(id)!;
      expect(fact.related).toEqual([id]);

      for (const locale of ["fr", "en"] as const) {
        const page = locale === "fr" ? fr : en;
        const row = page.chapters.flatMap((chapter) => chapter.stats).find((r) => r.id === id)!;
        // Multi-tier figures publish the first price. The TTC label may follow the last tier.
        const first = row.figure.match(/^\$?(\d+(?:[.,]\d+)?)/)![1];
        expect(Number(first.replace(",", "."))).toBe(row.valueInput);
        if (metric === "coding.subscription") {
          expect(group.valueType).toBe("localized_money");
          if (!isMoney(fact.value)) throw Error(id);
          const currency = locale === "fr" ? "EUR" : "USD";
          expect(row.unit).toBe(currency + " / mois");
          expect(row.figure).toContain(locale === "fr" ? "€" : "$");
          const tax = row.figure.match(/\b(TTC|HT)\b/)?.[1].toLowerCase();
          expect(tax).toBe(locale === "fr" ? "ttc" : undefined);
          const price = fact.value[locale];
          expect(price.value).toBe(row.valueInput);
          expect(price.currency).toBe(currency);
          expect(price.tax).toBe(locale === "fr" ? "ttc" : undefined);
        } else {
          expect(fact.value).toBe(row.valueInput);
          expect(row.figure).toContain(metric === "coding.swebench_pct" ? "%" : "$");
        }
      }
    });
  }
}
