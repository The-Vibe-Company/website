import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import fr from "../../content/data/cout-projet-ia/fr.json";
import en from "../../content/data/cout-projet-ia/en.json";
import { batchBytes } from "../../src/lib/enterprise-series-store";
import { observationsDir } from "../../src/lib/observation-store";
import type { Publication } from "../../src/lib/observations";
import { coutRules } from "./citation-rules/cout-projet-ia";
import { replayCitationRules } from "./citations";
import { scan } from "./connector";
import { connectors } from "./studies";

const dataset = "cout-projet-ia";
const editions = { fr, en };
type Locale = keyof typeof editions;

// See citation-rules/cout-projet-ia/manual.md for the category D decisions.
const manualRows = new Set(["cout-19", "cout-31"]);
const rowIds = Array.from({ length: 31 }, (_, i) => "cout-" + String(i + 1).padStart(2, "0"));

// Stored values normally use the first two figure measurements. These rows
// select different measurements or have an empty output field.
const storedPositions: Partial<Record<string, [number, number | null]>> = {
  "cout-01": [0, 2],
  "cout-04": [0, 2],
  "cout-05": [0, 2],
  "cout-10": [0, 2],
  "cout-11": [0, 2],
  "cout-12": [0, 2],
  "cout-13": [0, 2],
  "cout-15": [2, 3],
  "cout-25": [0, 2],
  "cout-26": [0, null],
  "cout-28": [0, 2],
  "cout-30": [2, 3],
};

function numberFrom(value: string | number, locale: Locale) {
  return Number(locale === "fr"
    ? String(value).replace(/[ \u00a0\u202f]/g, "").replace(",", ".")
    : String(value).replace(/[ ,]/g, ""));
}

function renderFigure(locale: Locale, template: string, values: number[], id: string) {
  const pattern = locale === "fr"
    ? /\d+(?:[ \u00a0\u202f]\d{3})*(?:,\d+)?/g
    : /\d+(?:,\d{3})*(?:\.\d+)?/g;
  // The inference extractors pin both prices per million tokens. The 1M
  // suffix is part of the unit, so it does not consume a measurement.
  const suffix = id === "cout-15" ? " / 1M tokens)" : "";
  if (!template.endsWith(suffix)) throw Error(locale + ": unexpected inference unit for " + id);
  const text = suffix ? template.slice(0, -suffix.length) : template;
  const tokens = text.match(pattern) ?? [];
  if (tokens.length !== values.length) throw Error(locale + ": incomplete figure evidence for " + id);

  let index = 0;
  const decimal = locale === "fr" ? "," : ".";
  return text.replace(pattern, token => {
    const value = values[index++];
    if (numberFrom(token, locale) !== value)
      throw Error(`${locale}: ${id} figure mismatch (published ${token}, replayed ${value})`);
    const precision = token.split(decimal)[1]?.length ?? 0;
    const [whole, fraction] = value.toFixed(precision).split(".");
    const separator = token.match(locale === "fr" ? /[ \u00a0\u202f]/ : /,/)?.[0];
    const integer = separator ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : whole;
    return fraction ? integer + decimal + fraction : integer;
  }) + suffix;
}

function gartnerFacts() {
  const batch = "ab7e2f7d1d347be6ea9064036fa20be3f472ac6dc74c9e7587629ca7e9e13b75";
  const publication: Publication = JSON.parse(batchBytes(batch, observationsDir));
  const connector = connectors.find(item => item.dataset === dataset && item.metric === "gartner.ai_spending");
  if (!connector) throw Error("Missing Gartner spending connector");
  const published = publication.changes.find(change => change.dataset === dataset && change.metric === connector.metric);
  const { facts, holds } = scan(connector, undefined, publication.proofs);
  const ordered = facts.toSorted((a, b) => a.key.localeCompare(b.key, "en"));
  if (holds.length || !published || !isDeepStrictEqual(ordered, published.facts))
    throw Error("Gartner spending replay differs from the pinned publication: " + JSON.stringify(holds));
  return facts;
}

export function generateCostEditions(selection = coutRules) {
  const replay = replayCitationRules(selection);
  const evidenceByRow = new Map<string, { value: number; source: string }[]>();
  for (const [index, rule] of selection.entries()) {
    const [id] = rule.figureIds;
    if (rule.dataset !== dataset || rule.metric !== "cout.figure" || rule.figureIds.length !== 1 ||
        !rowIds.includes(id) || manualRows.has(id))
      throw Error(rule.id + ": unexpected cost evidence");
    const result = replay[index];
    const value = result.normalized_value ?? numberFrom(result.value, "en");
    if (!Number.isFinite(value)) throw Error(rule.id + ": nonnumeric cost evidence");
    const values = evidenceByRow.get(id) ?? [];
    values.push({ value, source: rule.sourceUrl });
    evidenceByRow.set(id, values);
  }
  const gartner = gartnerFacts();

  function edition(locale: Locale) {
    const template = editions[locale];
    const ids = template.chapters.flatMap(chapter => chapter.stats.map(row => row.id)).sort();
    if (!isDeepStrictEqual(ids, rowIds)) throw Error(locale + ": unexpected cost rows");
    return {
      ...template,
      chapters: template.chapters.map(chapter => ({
        ...chapter,
        stats: chapter.stats.map(row => {
          if (manualRows.has(row.id)) return row;
          const evidence = evidenceByRow.get(row.id);
          if (!evidence || evidence.some(item => item.source !== row.url))
            throw Error(locale + ": missing or inconsistent source evidence for " + row.id);
          const values = evidence.map(item => item.value);
          const figure = renderFigure(locale, row.figure, values, row.id);
          const [inputPosition, outputPosition] = storedPositions[row.id] ?? [0, 1];
          let valueInput = values[inputPosition];
          let valueOutput = outputPosition === null ? null : values[outputPosition];

          // Gartner's stored fields are the 2026/2027 amounts. In cout-14
          // the 2027 cybersecurity amount is stored but absent from figure.
          const facts = gartner.filter(fact => fact.related?.includes(row.id) &&
            (row.id !== "cout-14" || fact.key.startsWith("cybersecurity.")));
          if (facts.length) {
            const input = facts.find(fact => fact.year === 2026);
            const output = facts.find(fact => fact.year === 2027);
            if (facts.length !== 2 || typeof input?.value !== "number" || typeof output?.value !== "number" ||
                facts.some(fact => !isDeepStrictEqual(fact.sources, [row.url])))
              throw Error(locale + ": incomplete Gartner spending evidence for " + row.id);
            valueInput = input.value;
            valueOutput = output.value;
          }

          const rebuilt = {
            ...row, figure, valueInput, valueOutput,
            citationText: row.citationText.replace(row.figure, figure),
            citationMarkdown: row.citationMarkdown.replace(row.figure, figure),
          };
          if (!isDeepStrictEqual(rebuilt, row))
            throw Error(`${locale}: ${row.id} differs from the published row (replayed ${figure}, ${valueInput}, ${valueOutput})`);
          return rebuilt;
        }),
      })),
    };
  }

  return { fr: edition("fr"), en: edition("en") };
}

export function writeOrCheckCostEditions(check: boolean, directory = join(import.meta.dir, "../../src/generated", dataset)) {
  const generated = generateCostEditions();
  if (!check) mkdirSync(directory, { recursive: true });
  for (const locale of ["fr", "en"] as const) {
    const target = join(directory, locale + ".json");
    const bytes = JSON.stringify(generated[locale], null, 2) + "\n";
    if (!check) writeFileSync(target, bytes);
    else if (readFileSync(target, "utf8") !== bytes) throw Error(locale + ": cost edition is stale");
  }
}

if (import.meta.main) writeOrCheckCostEditions(Bun.argv.includes("--check"));
