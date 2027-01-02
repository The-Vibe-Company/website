import { readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import fr from "../../content/data/prix-modeles-ia/fr.json";
import en from "../../content/data/prix-modeles-ia/en.json";
import { batchBytes } from "../../src/lib/enterprise-series-store";
import { observationsDir } from "../../src/lib/observation-store";
import { isMoney, type Publication } from "../../src/lib/observations";
import { rules } from "./citation-rules";
import { replayCitationRules } from "./citations";
import { scan } from "./connector";
import { replayPricingNotes } from "./prix-modeles-ia-notes";
import { connectors as prices } from "./pricing";
import { connectors as subscriptions } from "./subscriptions";
import captures from "./prix-modeles-ia-captures.json";

const dataset = "prix-modeles-ia";
const batch = "ab7e2f7d1d347be6ea9064036fa20be3f472ac6dc74c9e7587629ca7e9e13b75";
// Legacy editions supply order, prose and localized formatting for this cutover.
// Every primary or supplemental display rate is replaced from evidence below.
const editions = { fr, en };
type Locale = keyof typeof editions;

// Category D receipts. See citation-rules/prix-history/manual.md.
const manual = {
  "prix-31": { fr: [21, 26], en: [20, 25] },
  "prix-hist-56": { fr: [11.02, 32.68], en: [11.02, 32.68] },
  "prix-hist-57": { fr: [1.63, 5.51], en: [1.63, 5.51] },
  "prix-hist-58": { fr: [11.02, 32.68], en: [11.02, 32.68] },
  "prix-hist-59": { fr: [8, 24], en: [8, 24] },
  "prix-hist-60": { fr: [8, 24], en: [8, 24] },
};

function amounts(locale: Locale, text: string, kind: "price" | "discount" | "euro") {
  const pattern = kind === "discount" ? /(\d+)(?= ?%)/g : locale === "fr"
    ? /(?<![\d.,])(\d+(?:[ \u00a0\u202f]\d{3})*(?:,\d+)?)(?=\s*[$€])/g
    : /(?<=[$€])(\d+(?:,\d{3})*(?:\.\d+)?)(?!\d|[.,]\d)/g;
  return [...text.matchAll(pattern)].filter(match => kind !== "euro" ||
    (locale === "fr" ? text.slice(match.index + match[0].length).trimStart().startsWith("€")
      : text[match.index - 1] === "€"));
}

function render(locale: Locale, text: string, values: number[], kind: "price" | "discount" | "euro", id: string) {
  const matches = amounts(locale, text, kind);
  if (matches.length !== values.length) throw Error(id + ": unexpected number of display rates");
  let result = text;
  for (const [position, match] of [...matches.entries()].reverse()) {
    const [token] = match;
    const decimals = token.split(locale === "fr" ? "," : ".")[1]?.length ?? 0;
    const formatted = values[position].toFixed(decimals);
    // Preserve the original separators in the localized presentation.
    const [whole, fraction] = formatted.split(".");
    const separator = token.match(locale === "fr" ? /[ \u00a0\u202f]/ : /,/)?.[0];
    const integer = separator ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : whole;
    const replacement = fraction ? integer + (locale === "fr" ? "," : ".") + fraction : integer;
    result = result.slice(0, match.index) + replacement + result.slice(match.index + token.length);
  }
  return result;
}

export function generatePricingEditions() {
  const pub: Publication = JSON.parse(batchBytes(batch, observationsDir));
  const observations = { fr: new Map<string, number[]>(), en: new Map<string, number[]>() };
  function record(locale: Locale, id: string, position: number, value: number) {
    const values = observations[locale].get(id) ?? [];
    if (!Number.isFinite(value) || (values[position] !== undefined && values[position] !== value))
      throw Error(id + ": inconsistent observation");
    values[position] = value;
    observations[locale].set(id, values);
  }
  const connectors = [...prices, ...subscriptions];
  const staged = connectors.map(connector => {
    const { facts, holds } = scan(connector, undefined, captures);
    if (holds.some(hold => hold.key !== "prix-31" || hold.reason !== "UNSPECIFIED_FR_TAX"))
      throw Error(JSON.stringify({ metric: connector.metric, holds }));
    return { metric: connector.metric, facts };
  });
  for (const { metric, facts } of [...pub.changes.filter(change => change.dataset === dataset), ...staged]) {
    const position = /(?:^|[._])output_/.test(metric) ? 1 : 0;
    for (const fact of facts)
      for (const id of fact.related ?? [])
        for (const locale of ["fr", "en"] as const)
          record(locale, id, position, isMoney(fact.value) ? fact.value[locale].value : Number(fact.value));
  }
  const euroNotes = new Map<string, number[]>();
  const selection = rules.filter(rule => rule.dataset === dataset);
  const replayed = replayCitationRules(selection);
  for (const [index, rule] of selection.entries()) {
    const value = Number(String(replayed[index].value).replace(",", "."));
    const position = rule.metric.includes(".output_") ? 1 : 0;
    for (const id of rule.figureIds) {
      if (rule.metric === "pricing.input_eur" || rule.metric === "pricing.output_eur") {
        const values = euroNotes.get(id) ?? [];
        values[position] = value;
        euroNotes.set(id, values);
        continue;
      }
      for (const locale of ["fr", "en"] as const) {
        const figure = rule.publishedFigure?.[locale];
        if (rule.publishedFigure && !figure) continue;
        record(locale, id, figure?.position ?? position, value);
      }
    }
  }
  for (const [id, values] of Object.entries(manual))
    for (const locale of ["fr", "en"] as const)
      values[locale].forEach((value, position) => record(locale, id, position, value));

  const { listPrices, business, shared, thresholds } = replayPricingNotes(pub.proofs);

  function edition(locale: Locale) {
    const template = editions[locale];
    return {
      ...template,
      chapters: template.chapters.map(chapter => ({
        ...chapter,
        ...(chapter.anchors ? { anchors: chapter.anchors.map(anchor => anchor.id === "prix-43"
          ? { ...anchor, listInput: listPrices[0], listOutput: listPrices[1] }
          : anchor) } : {}),
        stats: chapter.stats.map(row => {
          const values = observations[locale].get(row.id);
          if (!values || Array.from(values).some(value => value === undefined))
            throw Error(row.id + ": missing observation");
          const kind = row.kind === "discount" ? "discount" : "price";
          const figure = render(locale, row.figure, values, kind, row.id);
          const citationText = render(locale, row.citationText, row.id === "prix-43" ? [...values, ...listPrices] : values, kind, row.id);
          const citationMarkdown = render(locale, row.citationMarkdown, values, kind, row.id);
          const notePrices = row.id === "prix-31" ? business[locale]
            : row.id === "prix-18" ? observations[locale].get("prix-01") : shared.get(row.id);
          const euro = euroNotes.get(row.id);
          const pricedNote = euro ? render(locale, row.note, euro, "euro", row.id)
            : notePrices ? render(locale, row.note, notePrices, "price", row.id) : row.note;
          const threshold = thresholds.get(row.id);
          const note = threshold === undefined ? pricedNote : pricedNote.replace(
            locale === "fr" ? /(?<=Au-delà de )[\d ]+(?= tokens)/g : /(?<=Above )[\d,]+(?= (?:input |prompt )?tokens)/g,
            threshold.toLocaleString("en-US").replaceAll(",", locale === "fr" ? " " : ","),
          );
          return {
            ...row, figure, citationText, citationMarkdown,
            note,
            valueInput: kind === "discount" ? null : values[0],
            valueOutput: ["api", "api-history", "batch"].includes(row.kind) ? values[1] : null,
          };
        }),
      })),
    };
  }

  const result = { fr: edition("fr"), en: edition("en") };
  for (const locale of ["fr", "en"] as const) {
    if (!isDeepStrictEqual(result[locale], editions[locale])) {
      const rows = result[locale].chapters.flatMap(chapter => chapter.stats);
      const oldRows = editions[locale].chapters.map(chapter => chapter.stats).flat();
      const changed = rows.filter((row, index) => !isDeepStrictEqual(row, oldRows[index]));
      throw Error(locale + ": observation-backed edition differs from the baseline: " +
        JSON.stringify(changed.map(row => [row.id, row.figure, row.citationMarkdown])));
    }
  }
  return result;
}

export function writeOrCheckPricingEditions(check: boolean) {
  for (const [locale, edition] of Object.entries(generatePricingEditions())) {
    const target = new URL("../../src/generated/prix-modeles-ia/" + locale + ".json", import.meta.url);
    const bytes = JSON.stringify(edition, null, 2) + "\n";
    if (!check) writeFileSync(target, bytes);
    else if (readFileSync(target, "utf8") !== bytes) throw Error(locale + ": pricing edition is stale");
  }
}

if (import.meta.main) writeOrCheckPricingEditions(Bun.argv.includes("--check"));
