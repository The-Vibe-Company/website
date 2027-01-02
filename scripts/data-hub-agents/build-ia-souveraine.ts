import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import fr from "../../content/data/ia-souveraine/fr.json";
import en from "../../content/data/ia-souveraine/en.json";
import { evidence } from "./citation-rules/ia-souveraine";
import { replayRule, sovereignEditorial } from "./ia-souveraine";

const editions = { fr, en };
const locales = ["fr", "en"] as const;
const expectedIds = Array.from({ length: 30 }, (_, i) => "souv-" + String(i + 1).padStart(2, "0"));

function replaceCitationPart(text: string, original: string, replacement: string, id: string) {
  const position = text.indexOf(original);
  if (position < 0 || text.indexOf(original, position + original.length) >= 0)
    throw Error(id + ": missing or ambiguous citation field");
  return text.slice(0, position) + replacement + text.slice(position + original.length);
}

export function generateSovereignEditions(selection = evidence) {
  if (!isDeepStrictEqual(selection.map(({ id }) => id).sort(), expectedIds))
    throw Error("Sovereign AI replay requires exactly one rule for each of souv-01 through souv-30");

  const rows = sovereignEditorial();
  const observations = new Map(selection.map(rule => [
    rule.id, { ...replayRule(rule, rows), url: rule.sourceUrl },
  ]));

  function edition(locale: keyof typeof editions, index: number) {
    const template = editions[locale];
    const result = {
      ...template,
      chapters: template.chapters.map(chapter => ({
        ...chapter,
        stats: chapter.stats.map(row => {
          const observation = observations.get(row.id);
          if (!observation) throw Error(row.id + ": missing observation");
          const { input, output, figures, url, supplementaryUrl } = observation;
          const figure = figures[index];
          let citationText = replaceCitationPart(row.citationText, row.figure, figure, row.id);
          citationText = replaceCitationPart(citationText, row.url, url, row.id);
          let citationMarkdown = replaceCitationPart(row.citationMarkdown, row.figure, figure, row.id);
          const supplementary = "labelCitationUrl" in row ? row.labelCitationUrl : undefined;
          if (supplementary !== supplementaryUrl) throw Error(row.id + ": inconsistent supplementary citation");
          if (supplementary && supplementaryUrl) {
            citationText = replaceCitationPart(citationText, supplementary, supplementaryUrl, row.id);
            citationMarkdown = replaceCitationPart(citationMarkdown, supplementary, supplementaryUrl, row.id);
          }
          return {
            ...row, figure, valueInput: input, valueOutput: output, url, citationText, citationMarkdown,
            ...(supplementaryUrl ? { labelCitationUrl: supplementaryUrl } : {}),
          };
        }),
      })),
    };
    if (!isDeepStrictEqual(result, template))
      throw Error(locale + ": observation-backed edition differs from the legacy template");
    return result;
  }

  return { fr: edition(locales[0], 0), en: edition(locales[1], 1) };
}

export function writeOrCheckSovereignEditions(check: boolean, directory = join(import.meta.dir, "../../src/generated/ia-souveraine")) {
  const generated = generateSovereignEditions();
  if (!check) mkdirSync(directory, { recursive: true });
  for (const locale of locales) {
    const target = join(directory, locale + ".json");
    const bytes = JSON.stringify(generated[locale], null, 2) + "\n";
    if (!check) writeFileSync(target, bytes);
    else if (readFileSync(target, "utf8") !== bytes) throw Error(locale + ": sovereign AI edition is stale");
  }
}

if (import.meta.main) writeOrCheckSovereignEditions(Bun.argv.includes("--check"));
