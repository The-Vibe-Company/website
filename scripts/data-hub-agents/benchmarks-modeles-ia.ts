import { readFileSync } from "node:fs";
import { benchmarkRules, dataset, scaleMetric, scaleRules } from "./citation-rules/benchmarks-modeles-ia";
import { verifyCitationRules } from "./citations";
import { scan, type Connector, type Rows } from "./connector";
import { verifyObservations } from "./observations";

const locales = ["fr", "en"] as const;
type Locale = typeof locales[number];
type Row = Rows[Locale][number];

export function benchmarkRows(): Rows {
  const rows = (locale: Locale) => {
    const page = JSON.parse(readFileSync("content/data/" + dataset + "/" + locale + ".json", "utf8"));
    return page.chapters.flatMap((chapter: { stats: Row[] }) => chapter.stats);
  };
  return { fr: rows("fr"), en: rows("en") };
}

function matchesRow(row: Row, locale: Locale, expected: {
  model: string; benchmark: string; source: string; sourceUrl: string; value: number; points?: boolean; lab?: boolean;
}) {
  const { model, benchmark, source, sourceUrl, value, points, lab } = expected;
  const figure = row.figure.match(points ? /^(\d+) points$/ :
    locale === "fr" ? /^(\d+(?:,\d+)?)\s+%$/ : /^(\d+(?:\.\d+)?)%$/);
  return row.model === model && row.label.includes(model) && row.label.includes(benchmark + (benchmark.startsWith("ARC-AGI") ? " (" : ",")) &&
    row.kind === (points ? "index" : lab ? "lab" : "benchmark") && row.source === source && row.url === sourceUrl &&
    row.unit === (points ? (locale === "fr" ? "points (indice AA)" : "points (AA index)") : "%") &&
    row.valueInput === value && row.valueOutput === null &&
    !!figure && Number(figure[1].replace(",", ".")) === value;
}

// Staged for review. The live registry does not select or publish this measure.
export const scaleFullHigh: Connector = {
  dataset,
  metric: "benchmarks." + scaleMetric,
  label: ["HLE-Diamond (Scale Labs, Full, effort high)", "HLE-Diamond (Scale Labs, Full, high effort)"],
  unit: ["%", "%"],
  precision: 2,
  description: ["Classement Scale Labs, vue Full, effort high.", "Scale Labs leaderboard, Full view, high effort."],
  extract({ rows, read, hold }) {
    const html = read(scaleRules[0].sourceUrl);
    return scaleRules.flatMap((rule, index) => {
      const matches = [...html.matchAll(new RegExp(rule.extractor.source, "g"))];
      const value = Number(matches[0]?.[1]);
      if (matches.length !== 1 || !Number.isFinite(value) || value < 0 || value > 100) {
        hold(rule.id, "MISSING_OR_AMBIGUOUS_FULL_HIGH_SCORE");
        return [];
      }
      const agrees = locales.every(locale => {
        const pair = rows[locale].filter(row => row.id === rule.id);
        const protocol = locale === "fr" ? "vue Full, effort high" : "Full view, high effort";
        const rank = (locale === "fr" ? "rang " : "rank ") + (index + 1);
        const effort = locale === "fr" ? "effort high" : "high effort";
        return pair.length === 1 && matchesRow(pair[0], locale, { ...rule, value }) &&
          pair[0].note.includes(protocol) && pair[0].label.endsWith(", " + effort + ", " + rank);
      });
      if (!agrees) {
        hold(rule.id, "EDITORIAL_MISMATCH");
        return [];
      }
      return [{ key: rule.key, related: [rule.id], name: [rule.model, rule.model] as [string, string],
        value, sources: [rule.sourceUrl] }];
    });
  },
};

const publishedMetrics = {
  "benchmarks.aa_index": ["Artificial Analysis Intelligence Index", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 41]],
  "benchmarks.hle_diamond": ["HLE-Diamond", [11, 12, 13, 14, 15, 16, 42]],
  "benchmarks.terminal_bench": ["Terminal-Bench 4.1", [19, 20, 21, 22, 23, 24, 43]],
  "benchmarks.frontier_code": ["FrontierCode-AA 2.0", [25, 26, 27]],
  "benchmarks.arc_agi_2": ["ARC-AGI-2", [28, 29, 30, 31]],
  "benchmarks.arc_agi_3": ["ARC-AGI-3 Standard", [32, 33, 34]],
} as const;

const error = (identity: string, problem: string): never => { throw Error(identity + ": " + problem); };

export function verifyBenchmarkPage(rows = benchmarkRows(), state = verifyObservations()) {
  const seen = new Set<string>();
  function checkRow(id: string, compare: (row: Row, locale: Locale) => boolean) {
    if (seen.has(id)) error(id, "duplicate evidence");
    seen.add(id);
    for (const locale of locales) {
      const pair = rows[locale].filter(row => row.id === id);
      if (pair.length !== 1 || !compare(pair[0], locale)) error(id + "/" + locale, "published row mismatch");
    }
  }

  const published: string[] = [];
  const unlinked: { metric: string; key: string; model: string; value: number }[] = [];
  for (const [metric, [benchmark, numbers]] of Object.entries(publishedMetrics)) {
    const group = state.groups.get(metric);
    const points = metric === "benchmarks.aa_index";
    const arc = metric.startsWith("benchmarks.arc_agi_");
    if (group?.dataset !== dataset || !group.unit.every(unit => unit === (points ? "points" : "%"))) {
      throw Error(metric + ": missing or incompatible published measure");
    }
    const expectedIds = new Set<number>(numbers);
    for (const { key, name, related, value, sources } of group.rows.values()) {
      if (typeof value !== "number" || sources.length !== 1) throw Error(metric + "/" + key + ": invalid fact");
      if (!related?.length) unlinked.push({ metric, key, model: name[0], value });
      for (const id of related ?? []) {
        const number = Number(id.slice("bench-".length));
        if (!expectedIds.delete(number)) error(metric + "/" + id, "unexpected editorial link");
        checkRow(id, (row, locale) => {
          const configured = name[locale === "fr" ? 0 : 1];
          const match = arc ? null : configured.match(/^(.+) \(([^()]+)\)$/);
          const model = match?.[1] === "Grok 5" ? "Grok 5 (beta)" : (match?.[1] ?? configured);
          const protocol = match && (locale === "fr" ? "configuration " + match[2] : match[2] + " configuration");
          return matchesRow(row, locale, {
            model, benchmark, source: arc ? "ARC Prize" : "Artificial Analysis", sourceUrl: sources[0], value, points,
          }) && (arc ? row.label.includes("Semi-Private") : !!protocol && row.label.endsWith(protocol));
        });
        published.push(id);
      }
    }
    if (expectedIds.size) error(metric, "missing editorial links " + [...expectedIds].join(", "));
  }

  verifyCitationRules(benchmarkRules);
  for (const rule of benchmarkRules) {
    checkRow(rule.id, (row, locale) =>
      matchesRow(row, locale, { ...rule, lab: rule.metric !== scaleFullHigh.metric }) && (rule.id !== "bench-37" ||
        row.label.endsWith(locale === "fr" ? "effort Xhigh" : "Xhigh effort")));
  }
  const { sourceUrl, archive } = scaleRules[0];
  const { facts, holds } = scan(scaleFullHigh, rows, { [sourceUrl]: archive });
  if (holds.length || facts.length !== scaleRules.length ||
      facts.some(fact => !scaleRules.some(rule => rule.key === fact.key && rule.value === fact.value))) {
    error(scaleFullHigh.metric, JSON.stringify(holds) + " or connector/citation disagreement");
  }

  for (const locale of locales) {
    if (rows[locale].length !== seen.size || rows[locale].some(row => !seen.has(row.id))) {
      error(locale, "editorial inventory differs from the replay inventory");
    }
  }
  return { published: published.sort(), citationOnly: benchmarkRules.map(rule => rule.id), unlinked };
}
