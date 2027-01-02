import { deepStrictEqual } from "node:assert";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import fr from "../../content/data/coding-agents/fr.json";
import en from "../../content/data/coding-agents/en.json";
import { readObservations } from "../../src/lib/observation-store";
import { isMoney, type Language } from "../../src/lib/observations";
import { codingRules } from "./citation-rules/coding-agents";
import { extract, jetbrains, leaderboard, terminal } from "./citation-rules/coding-agents/rendered";
import { freeMonth, yearlyPrices } from "./citation-rules/coding-agents/subscriptions";
import { replayCodingCharts } from "./coding-agents-charts";
import { replayCitationRules } from "./citations";

const edition = "d822cbf4246865415f61940a12959dcd103beb0fd72fb993842fa2d4962d498f";
const templates = { fr, en };

export function generateCodingEditions() {
  const publication = readObservations(edition);
  if (!publication) throw Error("Missing coding-agents publication");
  const groups = [...publication.groups.values()].filter(group => group.dataset === "coding-agents");
  const citations = replayCitationRules(codingRules);
  const { extra, tiers, notes } = replayCodingCharts(groups);
  const scores = leaderboard(extract(terminal));
  const plans = jetbrains.map(rule => ({ id: rule.id, prices: yearlyPrices(rule) }));

  function generate(locale: Language) {
    const values = new Map<string, { valueInput: number; figure?: string }>();
    function record(id: string, valueInput: number, figure?: string) {
      if (values.has(id) || !Number.isFinite(valueInput)) throw Error(id + ": invalid or duplicate value");
      values.set(id, { valueInput, figure });
    }
    for (const group of groups) {
      for (const { key, related, value } of group.rows.values()) {
        if (related?.length !== 1) throw Error(key + ": expected one editorial row");
        const amount = isMoney(value) ? value[locale].value : value;
        if (typeof amount !== "number") throw Error(key + ": expected a numeric observation");
        record(related[0], amount);
      }
    }
    for (const [i, rule] of codingRules.entries()) record(rule.id, Number(citations[i].value));
    for (const score of scores) record(score.id, score.valueInput, score[locale].figure);
    for (const plan of plans) record(plan.id, plan.prices[locale]);
    record("coding-40", freeMonth(locale));

    const template = templates[locale];
    const chapters = template.chapters.map(chapter => ({
      ...chapter,
      stats: chapter.stats.map(row => {
        // Category D: keep ChatGPT Business unchanged until the French tax basis is explicit.
        if (row.id === "coding-15") return row;
        const fact = values.get(row.id);
        if (!fact) throw Error(row.id + ": missing evidence");
        values.delete(row.id);
        const { valueInput } = fact;
        const other = row.id === "coding-05" ? tiers[locale] : extra.get(row.id) ?? [];
        const amounts = [valueInput, ...other];
        const figure = fact.figure ?? row.figure.replace(/\d+(?:[ ,]\d{3})*(?:[.,]\d+)?/g, () => {
          const value = amounts.shift();
          if (value === undefined) throw Error(row.id + ": unexpected figure amount");
          return value.toLocaleString(locale, { maximumFractionDigits: 10 }).replaceAll("\u202f", " ");
        });
        if (!fact.figure && amounts.length) throw Error(row.id + ": unused figure amounts");
        const inputs = [...(notes.get(row.id) ?? [])];
        const note = row.note.replace(/\b\d+\b/g, token => inputs.shift()?.toString() ?? token);
        if (inputs.length) throw Error(row.id + ": missing chart input");
        return {
          ...row, valueInput, figure, note,
          citationText: row.citationText.replace(row.figure, figure),
          citationMarkdown: row.citationMarkdown.replace(row.figure, figure),
        };
      }),
    }));
    if (values.size) throw Error("Unused evidence: " + [...values.keys()].join(", "));
    const result = { ...template, chapters };
    deepStrictEqual(result, template);
    return result;
  }
  return { fr: generate("fr"), en: generate("en") };
}

if (import.meta.main) {
  const dir = new URL("../../src/generated/coding-agents/", import.meta.url);
  const check = Bun.argv.includes("--check");
  if (!check) mkdirSync(dir, { recursive: true });
  for (const [locale, data] of Object.entries(generateCodingEditions())) {
    const path = new URL(locale + ".json", dir);
    const bytes = JSON.stringify(data, null, 2) + "\n";
    if (!check) writeFileSync(path, bytes);
    else if (readFileSync(path, "utf8") !== bytes) throw Error(locale + ": stale coding-agents edition");
  }
}
