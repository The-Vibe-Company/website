import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import fr from "../../content/data/prix-intelligence-ia/fr.json";
import en from "../../content/data/prix-intelligence-ia/en.json";
import { batchBytes } from "../../src/lib/enterprise-series-store";
import { observationsDir } from "../../src/lib/observation-store";
import type { Publication } from "../../src/lib/observations";
import { editorial, scan } from "./connector";
import { connectors } from "./models";
import { reconstructPrixIntelligence } from "./prix-intelligence";

const dataset = "prix-intelligence-ia";
const metric = "models.blended_usd";
const batch = "ab7e2f7d1d347be6ea9064036fa20be3f472ac6dc74c9e7587629ca7e9e13b75";
const observedIds = ["pareto-01", "pareto-02", "pareto-03", "pareto-04", "pareto-08", "pareto-13"];
const editions = { fr, en };

function publishedFacts() {
  const publication: Publication = JSON.parse(batchBytes(batch, observationsDir));
  const connector = connectors.find(item => item.dataset === dataset && item.metric === metric);
  const published = publication.changes.find(change => change.dataset === dataset && change.metric === metric);
  if (!connector || !published || !isDeepStrictEqual(published.facts.map(fact => fact.key), observedIds))
    throw Error("Unexpected published price/intelligence scope");

  // Recheck only the published observations against their own capture pins.
  const rows = editorial(dataset);
  for (const locale of ["fr", "en"] as const)
    rows[locale] = rows[locale].filter(row => observedIds.includes(row.id));
  const { facts, holds } = scan(connector, rows, publication.proofs);
  if (holds.length || !isDeepStrictEqual(facts.toSorted((a, b) => a.key.localeCompare(b.key, "en")), published.facts))
    throw Error("Price/intelligence replay differs from the pinned publication: " + JSON.stringify(holds));
  return new Map(published.facts.map(fact => [fact.key, fact]));
}

export function generatePrixIntelligenceEditions() {
  const replay = reconstructPrixIntelligence();
  const blocked = replay.filter(row => row.status === "blocked");
  if (blocked.length)
    throw Error(blocked.map(row => `[blocked] ${row.locale}/${row.id}: ${row.problems.join("; ")}`).join("\n"));

  const facts = publishedFacts();
  const byRow = new Map(replay.map(row => [row.locale + "/" + row.id, row.fields]));

  function edition(locale: keyof typeof editions) {
    const template = editions[locale];
    const money = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 8 });
    return {
      ...template,
      chapters: template.chapters.map(chapter => ({
        ...chapter,
        stats: chapter.stats.map(row => {
          const fields = byRow.get(locale + "/" + row.id);
          if (fields?.blendedPrice === undefined || fields.intelligenceIndex === undefined)
            throw Error(`[blocked] ${locale}/${row.id}: incomplete replay`);
          const value = facts.get(row.id)?.value ?? fields.blendedPrice;
          if (value !== fields.blendedPrice)
            throw Error(`[blocked] ${locale}/${row.id}: published observation differs from citation replay`);
          const amount = money.format(value);
          const score = fields.intelligenceIndex;
          const figure = locale === "fr"
            ? `${amount} $ blendé 3:1 par million de tokens pour ${score} points d'indice`
            : `$${amount} blended 3:1 per million tokens for ${score} index points`;
          const rebuilt = { ...row, ...fields, blendedPrice: value, figure };
          if (!isDeepStrictEqual(rebuilt, row))
            throw Error(`[blocked] ${locale}/${row.id}: rebuilt row differs from the editorial edition`);
          return rebuilt;
        }),
      })),
    };
  }

  // Both editions must pass before either can be written.
  return { fr: edition("fr"), en: edition("en") };
}

export function writeOrCheckPrixIntelligenceEditions(
  check: boolean,
  directory = join(import.meta.dir, "../../src/generated", dataset),
) {
  const generated = generatePrixIntelligenceEditions();
  if (!check) mkdirSync(directory, { recursive: true });
  for (const locale of ["fr", "en"] as const) {
    const target = join(directory, locale + ".json");
    const bytes = JSON.stringify(generated[locale], null, 2) + "\n";
    if (!check) writeFileSync(target, bytes);
    else if (readFileSync(target, "utf8") !== bytes) throw Error(locale + ": price/intelligence edition is stale");
  }
}

if (import.meta.main) writeOrCheckPrixIntelligenceEditions(Bun.argv.includes("--check"));
