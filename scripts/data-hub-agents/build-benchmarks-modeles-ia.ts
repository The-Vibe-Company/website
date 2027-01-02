import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import fr from "../../content/data/benchmarks-modeles-ia/fr.json";
import en from "../../content/data/benchmarks-modeles-ia/en.json";
import { benchmarkRows, verifyBenchmarkPage } from "./benchmarks-modeles-ia";
import { dataset } from "./citation-rules/benchmarks-modeles-ia";
import { verifyObservations } from "./observations";

export function generateBenchmarkEditions() {
  const state = verifyObservations();
  verifyBenchmarkPage(benchmarkRows(), state);
  const scores = new Map<string, number>();
  for (const group of state.groups.values()) {
    if (group.dataset !== dataset) continue;
    for (const { related, value } of group.rows.values()) {
      // Facts without editorial links remain available in the observation series.
      for (const id of related ?? []) {
        if (typeof value !== "number" || scores.has(id))
          throw Error(id + ": invalid or duplicate benchmark score");
        scores.set(id, value);
      }
    }
  }

  function edition(locale: "fr" | "en", template: typeof fr | typeof en) {
    const result = {
      ...template,
      chapters: template.chapters.map(chapter => ({
        ...chapter,
        stats: chapter.stats.map(row => {
          const value = scores.get(row.id);
          if (value === undefined) throw Error(row.id + ": missing benchmark observation");
          // Take precision and unit spacing from the editorial format.
          const [, fraction = "", suffix] = row.figure.match(/^\d+(?:[,.](\d+))?( points| ?%)$/) ?? [];
          if (!suffix) throw Error(row.id + ": unexpected figure format");
          const amount = value.toFixed(fraction.length);
          const figure = (locale === "fr" ? amount.replace(".", ",") : amount) + suffix;
          function citation(text: string) {
            const parts = text.split(": " + row.figure);
            if (parts.length !== 2) throw Error(row.id + ": expected one score in the citation");
            return parts.join(": " + figure);
          }
          return {
            ...row, figure, valueInput: value, valueOutput: null,
            citationText: citation(row.citationText),
            citationMarkdown: citation(row.citationMarkdown),
          };
        }),
      })),
    };
    if (!isDeepStrictEqual(result, template))
      throw Error(locale + ": generated benchmarks differ from the editorial edition");
    return result;
  }

  return { fr: edition("fr", fr), en: edition("en", en) };
}

export function writeOrCheckBenchmarkEditions(check: boolean) {
  const editions = generateBenchmarkEditions();
  const directory = join(import.meta.dir, "../../src/generated", dataset);
  if (!check) mkdirSync(directory, { recursive: true });
  for (const [locale, edition] of Object.entries(editions)) {
    const target = join(directory, locale + ".json");
    const bytes = JSON.stringify(edition, null, 2) + "\n";
    if (!check) writeFileSync(target, bytes);
    else if (readFileSync(target, "utf8") !== bytes) throw Error(locale + ": benchmark edition is stale");
  }
}

if (import.meta.main) writeOrCheckBenchmarkEditions(Bun.argv.includes("--check"));
