import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import fr from "../../content/data/modeles-open-weight/fr.json";
import en from "../../content/data/modeles-open-weight/en.json";
import { batchBytes } from "../../src/lib/enterprise-series-store";
import { observationsDir } from "../../src/lib/observation-store";
import type { Publication } from "../../src/lib/observations";
import { openWeightRules } from "./citation-rules/modeles-open-weight";
import { replayCitationRules } from "./citations";
import { scan } from "./connector";
import { connectors } from "./models";

const dataset = "modeles-open-weight";
const batch = "ab7e2f7d1d347be6ea9064036fa20be3f472ac6dc74c9e7587629ca7e9e13b75";
const templates = { fr, en };
const locales = ["fr", "en"] as const;
const rows = { fr: fr.chapters.flatMap(chapter => chapter.stats), en: en.chapters.flatMap(chapter => chapter.stats) };
const expectedIds = Array.from({ length: 35 }, (_, index) => "ow-" + String(index + 1).padStart(2, "0"));

function replaceFields(text: string, pattern: RegExp, values: (string | number)[], id: string) {
  if ([...text.matchAll(pattern)].length !== values.length)
    throw Error(id + ": unexpected template fields");
  let position = 0;
  return text.replace(pattern, () => String(values[position++]));
}

export function generateOpenWeightEditions(selection = openWeightRules) {
  const { proofs, changes }: Publication = JSON.parse(batchBytes(batch, observationsDir));
  const measures = new Map<string, string | number>();
  for (const [metric, field] of [
    ["total_parameters", "total"], ["active_parameters", "active"], ["open_index", "score"],
  ] as const) {
    const name = "models." + metric;
    const connector = connectors.find(item => item.dataset === dataset && item.metric === name);
    const published = changes.find(item => item.dataset === dataset && item.metric === name);
    if (!connector || !published) throw Error(name + ": missing published series");
    const ids = new Set(published.facts.flatMap(fact => fact.related ?? []));
    const scope = { fr: rows.fr.filter(row => ids.has(row.id)), en: rows.en.filter(row => ids.has(row.id)) };
    const { facts, holds } = scan(connector, scope, proofs);
    // The historical index capture predates the separately pinned January 2 speeds.
    for (const { key, reason } of holds) {
      if (field !== "score" || !/^ow-2[0-6]\.speed$/.test(key) ||
          reason !== "Missing or conflicting output speed (tok/s)")
        throw Error(key + ": " + reason);
    }
    if (facts.length !== published.facts.length) throw Error(name + ": incomplete pinned replay");
    for (const { key, value, sources, related } of facts) {
      const saved = published.facts.find(fact => fact.key === key);
      if (typeof value !== "number" || saved?.value !== value ||
          !isDeepStrictEqual(saved.sources, sources) || !isDeepStrictEqual(related, [key]))
        throw Error(key + ": pinned replay differs from " + name);
      measures.set(key + "." + field, value);
    }
  }
  const replayed = replayCitationRules(selection);
  for (const [index, rule] of selection.entries()) {
    if (rule.dataset !== dataset || measures.has(rule.key) ||
        !isDeepStrictEqual(rule.figureIds, [rule.key.split(".")[0]]))
      throw Error(rule.key + ": invalid citation binding");
    measures.set(rule.key, replayed[index].value);
  }
  const bindings = new Map(selection.map(rule => [rule.key, rule]));

  function edition(locale: typeof locales[number]) {
    const template = templates[locale];
    const french = locale === "fr";
    if (!isDeepStrictEqual(rows[locale].map(row => row.id).sort(), expectedIds))
      throw Error(locale + ": expected ow-01 through ow-35");
    const local = (value: number, decimals?: number) => {
      const text = decimals === undefined ? String(value) : value.toFixed(decimals);
      return french ? text.replace(".", ",") : text;
    };
    const money = (value: number, decimals = 2) => french
      ? local(value, decimals) + " $" : "$" + local(value, decimals);
    const pricePattern = french ? /\d+,\d+ \$/g : /\$\d+\.\d+/g;
    return {
      ...template,
      chapters: template.chapters.map(chapter => ({
        ...chapter,
        stats: chapter.stats.map(row => {
          const { id } = row;
          const number = (field: string) => {
            const value = measures.get(id + "." + field);
            if (typeof value !== "number") throw Error(id + ": missing numeric " + field);
            return value;
          };
          const string = (field: string) => {
            const value = measures.get(id + "." + field);
            if (typeof value !== "string") throw Error(id + ": missing text " + field);
            return value;
          };
          let { label, note, checkedAt } = row;
          let figure: string;
          let valueInput: number | null = null;
          let valueOutput: number | null = null;
          if (id <= "ow-10") {
            valueInput = number("total");
            valueOutput = number("active");
            const total = valueInput >= 1000 ? local(valueInput / 1000) + "T" : local(valueInput) + "B";
            figure = total + (french ? " totaux / " : " total / ") + local(valueOutput) + (french ? "B actifs" : "B active");
            if (id === "ow-05") {
              const active = french ? /\d+(?=B actifs en entrée)/g : /\d+(?=B active input)/g;
              label = replaceFields(label, active, [number("active-input")], id);
            }
          } else if (id === "ow-11") {
            valueInput = number("dense");
            valueOutput = number("active");
            figure = local(valueInput) + (french ? "B denses / " : "B dense / ") +
              local(number("moe")) + "B MoE (" + local(valueOutput) + (french ? "B actifs)" : "B active)");
          } else if (id === "ow-12") {
            const licence = string("flash-license");
            if (licence !== "MIT License" || licence !== string("v4-pro-license") || licence !== string("r1-license"))
              throw Error(id + ": inconsistent license evidence");
            figure = french ? "Licence MIT" : licence;
          } else if (id === "ow-13") {
            const [name, version] = string("license").split("-");
            figure = name[0].toUpperCase() + name.slice(1) + " " + version;
          } else if (id === "ow-14" || id === "ow-15") {
            figure = string("license");
          } else if (id === "ow-16") {
            const variant = string("modified-mit");
            if (variant !== "modified MIT") throw Error(id + ": unexpected license variant");
            figure = string("flash-nano-license") + (french ? " (MIT modifiée) / " : " (" + variant + ") / ") +
              string("large-4-license");
          } else if (id === "ow-17") {
            const threshold = number("maas-billion-usd");
            valueInput = threshold * 1000;
            const thresholdPattern = french ? /\d+(?= milliard \$)/g : /(?<=\$)\d+(?=B aggregate revenue)/g;
            label = replaceFields(label, thresholdPattern, [threshold], id);
            figure = string("license") + (french ? ` (seuil MaaS ${threshold} Md $)` : ` ($${threshold}B MaaS threshold)`);
          } else if (id === "ow-18") {
            valueInput = number("million-mau");
            valueOutput = number("million-usd");
            label = replaceFields(label, /\d+(?=M MAU)/g, [valueInput], id);
            const threshold = french ? /\d+(?=M \$)/g : /(?<=\$)\d+(?=M)/g;
            label = replaceFields(label, threshold, [valueOutput, number("maas-million-usd")], id);
            figure = string("license") + ` (${valueInput}M MAU / ` + (french ? `${valueOutput}M $)` : `$${valueOutput}M)`);
          } else if (id === "ow-19") {
            valueInput = number("million-mau");
            figure = string("license") + ` (${valueInput}M MAU)`;
            const threshold = french ? /\d+(?= millions)/g : /\d+(?= million)/g;
            label = replaceFields(label, threshold, [valueInput], id);
            note = replaceFields(note, threshold, [valueInput], id);
          } else if (id <= "ow-26") {
            valueInput = number("score");
            valueOutput = number("speed");
            const speed = bindings.get(id + ".speed");
            if (!speed || speed.sourceUrl !== row.url) throw Error(id + ": missing speed source");
            checkedAt = speed.archive.capturedAt.slice(0, 10);
            figure = valueInput + " points";
            label = replaceFields(label, /\d+(?= tok\/s)/g, [valueOutput], id);
            note = replaceFields(note, pricePattern, [money(number("task-cost"))], id);
            if (id === "ow-22" || id === "ow-24")
              note = replaceFields(note, /\d+[.,]\d+(?= minutes)/g, [local(number("task-minutes"), 1)], id);
          } else if (id <= "ow-31") {
            const pair = (input: number, output: number, decimals = 2) =>
              money(input, decimals) + " / " + money(output);
            if (id === "ow-29") {
              valueInput = number("off-peak-input");
              valueOutput = number("off-peak-output");
              const peakInput = number("peak-input");
              const peakOutput = number("peak-output");
              if (string("off-peak-discount") !== "half" || peakInput !== 2 * valueInput || peakOutput !== 2 * valueOutput)
                throw Error(id + ": inconsistent off-peak rates");
              const discount = (1 - valueInput / peakInput) * 100;
              label = replaceFields(label, /\d+(?= ?%)/g, [discount], id);
              label = replaceFields(label, pricePattern, [money(number("cached-off-peak"), 3)], id);
              figure = pair(valueInput, valueOutput) + (french ? " (creuses) et " : " (off-peak) and ") +
                pair(peakInput, peakOutput) + (french ? " (pleines)" : " (peak)");
            } else if (id === "ow-31") {
              valueInput = number("kimi-input");
              valueOutput = number("kimi-output");
              const glmInput = number("glm-input");
              const glmOutput = number("glm-output");
              if (string("glm-provider") !== "Z.ai") throw Error(id + ": unexpected GLM provider");
              figure = pair(valueInput, valueOutput) + ` (${string("kimi-provider")})` +
                (french ? " et " : " and ") + pair(glmInput, glmOutput) + " (GLM)";
              label = replaceFields(label, pricePattern, [valueInput, valueOutput, glmInput, glmOutput].map(value => money(value)), id);
            } else {
              valueInput = number("input");
              valueOutput = number("output");
              const inputDecimals = id === "ow-28" ? 3 : 2;
              const prices = [money(valueInput, inputDecimals)];
              if (id === "ow-27") {
                if (string("provider") !== "Alibaba") throw Error(id + ": unexpected Qwen provider");
              } else {
                prices.push(money(number("cached-input"), id === "ow-28" ? 4 : 3));
              }
              prices.push(money(valueOutput));
              label = replaceFields(label, pricePattern, prices, id);
              figure = pair(valueInput, valueOutput, inputDecimals) + (french ? " par 1M tokens" : " per 1M tokens");
            }
          } else if (id === "ow-32" || id === "ow-34") {
            const gpu = /^single NVIDIA (\w+) GPU$/.exec(string("gpu"));
            if (!gpu) throw Error(id + ": unsupported GPU evidence");
            valueInput = 1;
            figure = french ? `1 GPU NVIDIA ${gpu[1]}` : `1 NVIDIA ${gpu[1]} GPU`;
          } else if (id === "ow-33") {
            valueInput = number("120b");
            valueOutput = number("20b");
            const unit = french ? "Go" : "GB";
            figure = `${valueInput} ${unit} (120b) / ${valueOutput} ${unit} (20b)`;
          } else {
            valueInput = number("total");
            figure = valueInput + (french ? "B paramètres (" : "B parameters (") + string("license") + ")";
          }

          const citationPrefix = row.label + " : " + row.figure;
          if (!row.citationText.startsWith(citationPrefix) || !row.citationMarkdown.includes(row.figure))
            throw Error(id + ": unexpected citation template");
          const result = {
            ...row, figure, valueInput, valueOutput, label, note, checkedAt,
            citationText: label + " : " + figure + row.citationText.slice(citationPrefix.length),
            citationMarkdown: row.citationMarkdown.replace(row.figure, figure),
          };
          if (!isDeepStrictEqual(result, row))
            throw Error(locale + "/" + id + ": replay differs from published row: " +
              Object.keys(result).filter(key => !isDeepStrictEqual(result[key as keyof typeof result], row[key as keyof typeof row])).join(", "));
          return result;
        }),
      })),
    };
  }

  return { fr: edition("fr"), en: edition("en") };
}

export function writeOrCheckOpenWeightEditions(check: boolean) {
  const editions = generateOpenWeightEditions();
  const directory = new URL("../../src/generated/modeles-open-weight/", import.meta.url);
  if (!check) mkdirSync(directory, { recursive: true });
  for (const locale of locales) {
    const target = new URL(locale + ".json", directory);
    const bytes = JSON.stringify(editions[locale], null, 2) + "\n";
    if (!check) writeFileSync(target, bytes);
    else if (readFileSync(target, "utf8") !== bytes) throw Error(locale + ": open-weight edition is stale");
    console.log(`[ok] ${locale}: 35 replayed, 0 blocked, 0 category D`);
  }
}

if (import.meta.main) writeOrCheckOpenWeightEditions(Bun.argv.includes("--check"));
