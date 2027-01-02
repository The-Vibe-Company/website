import { readFileSync } from "node:fs";
import { join } from "node:path";
import { hash } from "../../src/lib/enterprise-series-store";
import type { Stat } from "../../src/lib/data-hub";
import type { Proof } from "../../src/lib/observations";
import { archive } from "./connector";
import { rules } from "./citation-rules";

type SourceConversion = {
  source_value: string;
  source_unit: "USD / 1K tokens" | "US cents / 1M tokens";
  conversion: { factor: "1000" | "0.01"; to_unit: "USD / 1M tokens" };
};

export type CitationRule = {
  id: string;
  dataset: string;
  metric: string;
  key: string;
  figureIds: string[];
  sourceUrl: string;
  publishedModel?: string;
  publishedFigure?: Partial<Record<"fr" | "en", { position: number; currency: "EUR" | "USD" }>>;
  publishedPriceUrl?: string; // Check the bilingual USD/token row, including when its URL has moved.
  archive: Proof;
  fixturePath: string;
  archiveSection?: string; // Exact level-two Markdown heading, for repeated tables.
  sha256: string;
  passage?: string; // Omit when the fixture itself is the exact passage.
  extractor: RegExp; // Exactly one match, with the value in group 1.
  value: string | number;
  sourceConversion?: SourceConversion;
};

function decimalFigurePrices(figure: string, locale: "fr" | "en") {
  if (locale === "fr") {
    return [...figure.matchAll(/(?<![\d.,])(\d+(?:[ \u00a0\u202f]\d{3})*(?:,\d+)?)\s*([$€])/g)]
      .map(([, amount, symbol]) => ({ value: amount.replace(/[ \u00a0\u202f]/g, "").replace(",", "."), symbol }));
  }
  return [...figure.matchAll(/([$€])(\d+(?:,\d{3})*(?:\.\d+)?)(?![\d.]|,\d)/g)]
    .map(([, symbol, amount]) => ({ value: amount.replaceAll(",", ""), symbol }));
}

export function figurePrices(figure: string, locale: "fr" | "en") {
  return decimalFigurePrices(figure, locale).map(({ value, symbol }) => ({ value: Number(value), symbol }));
}

function multiplyDecimals(amount: string, factor: string) {
  const [whole, fraction = ""] = amount.split(".");
  const [factorWhole, factorFraction = ""] = factor.split(".");
  const scale = fraction.length + factorFraction.length;
  const digits = (BigInt(whole + fraction) * BigInt(factorWhole + factorFraction))
    .toString().padStart(scale + 1, "0");
  if (!scale) return digits;
  const decimal = digits.slice(-scale).replace(/0+$/, "");
  return digits.slice(0, -scale) + (decimal ? "." + decimal : "");
}

export function replayCitationRules(selection = rules) {
  const ids = new Set<string>();
  const results: Array<{ id: string; value: string | number } & Partial<SourceConversion>> = [];
  const figures = new Map<string, Stat[]>();
  function rowsFor(locale: "fr" | "en") {
    if (!figures.has(locale)) {
      const file = JSON.parse(readFileSync(join("content/data/prix-modeles-ia", locale + ".json"), "utf8"));
      figures.set(locale, file.chapters.flatMap((chapter: { stats: Stat[] }) => chapter.stats));
    }
    return figures.get(locale)!;
  }
  for (const rule of selection) {
    const { id, extractor, value, sourceConversion } = rule;
    if (ids.has(id) || !rule.figureIds.length ||
        [id, rule.dataset, rule.metric, rule.key, ...rule.figureIds].some(s => !s.trim()))
      throw Error(id + ": invalid citation identity");
    ids.add(id);
    if (!rule.archive?.digest || !rule.archive.capturedAt || !rule.sourceUrl)
      throw Error(id + ": missing archive link");
    if (!/^(?:(?:prix-history|coding-agents|cout-projet-ia)\/)?[\w.-]+\.(html|txt|md)$/.test(rule.fixturePath)) throw Error(id + ": invalid fixture path");
    const bytes = readFileSync(join(import.meta.dir, "citation-rules", rule.fixturePath));
    if (hash(bytes) !== rule.sha256) throw Error(id + ": fixture checksum");
    const extract = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const { body } = archive(rule.sourceUrl, rule.archive);
    const scope = rule.archiveSection
      ? body.split(/^## /m).filter(section => ("## " + section).startsWith(rule.archiveSection + "\n"))
      : [body];
    if (scope.length !== 1 || !scope[0].includes(extract)) throw Error(id + ": extract absent from archive");
    const passage = rule.passage ?? extract;
    if (!passage.trim() || !extract.includes(passage)) throw Error(id + ": missing passage");
    const pattern = new RegExp(extractor.source, extractor.flags.replace("g", "") + "g");
    const matches = [...passage.matchAll(pattern)];
    const raw = matches[0]?.[1];
    const sourceValue = sourceConversion?.source_value ?? value;
    if (matches.length !== 1 || !raw?.trim() ||
        (typeof sourceValue === "number" ? !Number.isFinite(sourceValue) || Number(raw) !== sourceValue : raw !== sourceValue))
      throw Error(id + ": extracted value mismatch");
    let converted: string | undefined;
    if (sourceConversion) {
      const { source_unit, conversion } = sourceConversion;
      const factors = { "USD / 1K tokens": "1000", "US cents / 1M tokens": "0.01" };
      if (!rule.publishedPriceUrl || conversion.to_unit !== "USD / 1M tokens" ||
          conversion.factor !== factors[source_unit] || !/^\d+(?:\.\d+)?$/.test(raw))
        throw Error(id + ": invalid source unit or conversion");
      converted = multiplyDecimals(raw, conversion.factor);
      if (converted !== String(value))
        throw Error(id + ": converted value mismatch (" + converted + " vs " + value + ")");
    }
    results.push({ id, value: converted ?? value, ...sourceConversion });
    if (!rule.publishedPriceUrl && !rule.publishedFigure) continue;
    const field = rule.metric === "pricing.input_usd" ? "valueInput" :
      rule.metric === "pricing.output_usd" ? "valueOutput" : undefined;
    for (const locale of ["fr", "en"] as const) {
      const expected = rule.publishedPriceUrl
        ? { position: field === "valueInput" ? 0 : 1, currency: "USD" }
        : rule.publishedFigure?.[locale];
      if (!expected) continue;
      for (const figureId of rule.figureIds) {
        const row = rowsFor(locale).find(item => item.id === figureId);
        if (rule.publishedPriceUrl &&
            (!row || !field || typeof value !== "number" || row.url !== rule.publishedPriceUrl ||
              row.model !== rule.publishedModel || row.unit !== "USD / 1M tokens" ||
              (converted !== undefined ? String(row[field]) !== converted : row[field] !== value)))
          throw Error(`${id}: published price mismatch (${locale}, ${figureId}, replayed ${converted ?? value}, published ${field && row?.[field]})`);
        const price = decimalFigurePrices(row?.figure ?? "", locale)[expected.position];
        const symbol = expected.currency === "EUR" ? "€" : "$";
        if (rule.dataset !== "prix-modeles-ia" || !price || price.symbol !== symbol ||
            (converted !== undefined ? multiplyDecimals(price.value, "1") !== converted :
              Number(price.value) !== Number(String(value).replace(",", "."))))
          throw Error(id + ": published figure mismatch (" + locale + ", " + figureId + ")");
      }
    }
  }
  return results;
}

export function verifyCitationRules(selection = rules) {
  return replayCitationRules(selection).length;
}

if (import.meta.main) {
  const results = replayCitationRules();
  for (const result of results) {
    if (result.conversion) console.log(JSON.stringify(result));
  }
  console.log(`[ok] ${results.length} citations replayed offline`);
}
