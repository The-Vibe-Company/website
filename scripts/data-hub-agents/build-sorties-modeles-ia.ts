import { readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import fr from "../../content/data/sorties-modeles-ia/fr.json";
import en from "../../content/data/sorties-modeles-ia/en.json";
import { gapInDays } from "../../src/lib/observation-derived";
import { replayReleaseNotes } from "./sorties-modeles-ia-notes";
import { gaps, isoDate, replayReleaseEvidence } from "./sorties-modeles-ia";

const editions = { fr, en };
type Locale = keyof typeof editions;

function releaseDate(locale: Locale, value: number, withYear = true) {
  const date = new Date(isoDate(value) + "T00:00:00Z");
  const formatted = new Intl.DateTimeFormat(locale, {
    day: "numeric", month: "long", ...(withYear ? { year: "numeric" } : {}), timeZone: "UTC",
  }).format(date);
  return locale === "fr" ? formatted.replace(/^1 /, "1er ") : formatted;
}

const cadenceLabelDates = {
  "rel-27": gaps["rel-27"][0],
  "rel-29": gaps["rel-29"][0],
  "rel-30": gaps["rel-30"][0],
} as const;

const cadenceNoteDates = {
  "rel-27": gaps["rel-27"][1],
  "rel-29": gaps["rel-29"][1],
} as const;

function replaceMeasurements(text: string, pattern: RegExp, values: readonly (number | string)[], id: string) {
  const matches = [...text.matchAll(pattern)];
  if (matches.length !== values.length) throw Error(id + ": unexpected measurement count in template");
  let index = 0;
  return text.replace(pattern, () => String(values[index++]));
}

function compactTokens(value: number) {
  return value % 1_000_000 === 0 ? value / 1_000_000 + "M" : value / 1_000 + "K";
}

export function generateReleaseEditions() {
  const { results, values, sources } = replayReleaseEvidence();
  const { openWeights, contexts, grokPreviousDate, geminiLaunch, hydrogenDate, deepSeekGaDate } = replayReleaseNotes();
  function measure(id: string, index = 0) {
    const value = values.get(id)?.[index];
    if (value === undefined) throw Error(id + ": missing release measurement");
    return value;
  }
  const grokGap = gapInDays(grokPreviousDate, isoDate(measure("rel-14")));
  function edition(locale: Locale) {
    const template = editions[locale];
    const { D, blocked } = results[locale];
    if (D.length || blocked.length) throw Error(locale + ": unverified releases: " + [...D, ...blocked].join(", "));
    const monthNames = Array.from({ length: 12 }, (_, month) =>
      new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" })
        .format(Date.UTC(2026, month, 1))).join("|");
    const dayPattern = locale === "fr" ? new RegExp(`\\d+(?:er)? (?:${monthNames})(?: \\d{4})?`, "g")
      : new RegExp(`(?:${monthNames}) \\d{1,2}(?!\\d)(?:, \\d{4})?`, "g");
    const formatIso = (date: string, withYear = true) =>
      releaseDate(locale, Number(date.replaceAll("-", "")), withYear);
    const gapPattern = locale === "fr" ? /\d+(?= jours)/g : /\d+(?= days)/g;
    function dates(text: string, keys: readonly string[], withYear: boolean, id: string) {
      return replaceMeasurements(text, dayPattern, keys.map(key => releaseDate(locale, measure(key), withYear)), id);
    }
    const faq = template.faq.map((item, index) => {
      const { a } = item;
      if (index === 1) return { ...item, a: replaceMeasurements(a, gapPattern,
        [measure("rel-28", 1), measure("rel-27"), grokGap, measure("rel-30")], "cadence FAQ") };
      if (index === 2) {
        const million = measure("rel-32") / 1_000_000;
        const lead = locale === "fr" ? (million === 1 ? "Le million" : `Les ${million} millions`)
          : (million === 1 ? "One million" : `${million} million`);
        return { ...item, a: replaceMeasurements(a, /^(?:Le million|One million)|\d+K/g,
          [lead, compactTokens(measure("rel-33"))], "context FAQ") };
      }
      if (index === 3) return { ...item, a: dates(a, ["rel-07", "rel-08"], true, "gpt-oss FAQ") };
      return item;
    });
    return {
      ...template, faq,
      chapters: template.chapters.map(chapter => ({
        ...chapter,
        stats: chapter.stats.map(row => {
          const measurements = values.get(row.id);
          const url = sources.get(row.id);
          if (!measurements || !url || url !== row.url) throw Error(row.id + ": missing or changed replay source");
          const [valueInput, output] = measurements;
          let { figure, label, note, year } = row;
          if (row.kind === "release") {
            figure = releaseDate(locale, valueInput);
            year = isoDate(valueInput).slice(0, 4);
          } else if (row.kind === "context") {
            figure = compactTokens(valueInput) + " tokens";
            if (output !== undefined) {
              const pattern = row.id === "rel-32" ? /\d+K(?= (?:en sortie|max output))/g : /\d+K/g;
              label = replaceMeasurements(label, pattern, row.id === "rel-32"
                ? [compactTokens(output)] : measurements.map(compactTokens), row.id);
              if (row.id === "rel-32")
                note = replaceMeasurements(note, /\d+[KM](?= (?:tokens|en sortie|max output))/g,
                  measurements.map(compactTokens), row.id);
            }
          } else if (row.kind === "cadence") {
            figure = replaceMeasurements(figure, gapPattern, row.id === "rel-28"
              ? measurements : [valueInput], row.id);
            if (row.id === "rel-28") label = replaceMeasurements(label, gapPattern, [output], row.id);
            if (Object.hasOwn(cadenceLabelDates, row.id))
              label = dates(label, cadenceLabelDates[row.id as keyof typeof cadenceLabelDates], true, row.id);
            if (row.id === "rel-28") {
              const carbon = isoDate(measure("rel-16"));
              const neon = isoDate(measure("rel-17"));
              note = replaceMeasurements(note, dayPattern,
                [carbon, hydrogenDate, neon].map(date => formatIso(date, false)), row.id);
            } else if (Object.hasOwn(cadenceNoteDates, row.id))
              note = dates(note, cadenceNoteDates[row.id as keyof typeof cadenceNoteDates], row.id === "rel-29", row.id);
            if (row.id === "rel-27" || row.id === "rel-29")
              note = replaceMeasurements(note, gapPattern, [output], row.id);
          } else {
            throw Error(row.id + ": unknown release row kind");
          }

          const weights = openWeights.get(row.id);
          if (weights) label = replaceMeasurements(label, /(?<![\w.-])\d+(?:[.,]\d+)?[BT]\b/g,
            weights.map(value => locale === "fr" ? value.replace(".", ",") : value), row.id);
          const context = contexts.get(row.id)?.map(value => value.toUpperCase());
          if (context) {
            const tokenPattern = /\d+[KM]\b/g;
            if (label.match(tokenPattern)) label = replaceMeasurements(label, tokenPattern, context, row.id);
            if (note.match(tokenPattern))
              note = replaceMeasurements(note, tokenPattern, context, row.id);
          }
          if (row.id === "rel-56") {
            const launch = /\d+M(?=,? (?:puis|then))/g;
            label = replaceMeasurements(label, launch, [geminiLaunch + "M"], row.id);
            note = replaceMeasurements(note, launch, [geminiLaunch + "M"], row.id);
          }
          if (row.id === "rel-03" || row.id === "rel-31")
            note = replaceMeasurements(note, /\d+(?= millions? (?:de )?tokens)/g, [measure("rel-31") / 1_000_000], row.id);
          if (row.id === "rel-20")
            note = replaceMeasurements(note, /\d+K/g, [compactTokens(measure("rel-33"))], row.id);
          if (row.id === "rel-14") {
            label = replaceMeasurements(label, gapPattern, [grokGap], row.id);
            const firstDate = [...note.matchAll(dayPattern)][0]?.[0];
            if (!firstDate) throw Error(row.id + ": missing previous launch date template");
            note = note.replace(firstDate, formatIso(grokPreviousDate));
          }

          if (row.id === "rel-17") {
            label = replaceMeasurements(label, gapPattern, [gapInDays(hydrogenDate, isoDate(valueInput))], row.id);
            label = replaceMeasurements(label, dayPattern, [formatIso(hydrogenDate)], row.id);
          }
          if (row.id === "rel-21")
            note = replaceMeasurements(note, dayPattern, [formatIso(deepSeekGaDate)], row.id);

          // Preserve citation wording, reading dates and public replay metadata.
          // Reinsert the evidence-backed label, figure and primary URL.
          const textTail = row.citationText.slice(row.label.length);
          if (!row.citationText.startsWith(row.label) || !textTail.includes(row.figure) ||
              !textTail.includes(row.url) || !row.citationMarkdown.includes(row.figure))
            throw Error(row.id + ": unexpected citation template");
          return {
            ...row, figure, label, note, year, url, valueInput, valueOutput: output ?? null,
            citationText: label + textTail.replace(row.figure, figure).replace(row.url, url),
            citationMarkdown: row.citationMarkdown.replace(row.figure, figure),
          };
        }),
      })),
    };
  }
  const generated = { fr: edition("fr"), en: edition("en") };
  for (const locale of ["fr", "en"] as const) {
    if (!isDeepStrictEqual(generated[locale], editions[locale])) {
      const rows = generated[locale].chapters.flatMap(chapter => chapter.stats);
      const baseline = editions[locale].chapters.map(chapter => chapter.stats).flat();
      throw Error(locale + ": release edition differs from baseline for " +
        rows.filter((row, index) => !isDeepStrictEqual(row, baseline[index])).map(row => row.id).join(", "));
    }
  }
  return generated;
}

export function writeOrCheckReleaseEditions(check: boolean) {
  for (const [locale, edition] of Object.entries(generateReleaseEditions())) {
    const target = new URL("../../src/generated/sorties-modeles-ia/" + locale + ".json", import.meta.url);
    const bytes = JSON.stringify(edition, null, 2) + "\n";
    if (!check) writeFileSync(target, bytes);
    else if (readFileSync(target, "utf8") !== bytes) throw Error(locale + ": release edition is stale");
  }
}

if (import.meta.main) writeOrCheckReleaseEditions(Bun.argv.includes("--check"));
