import { benchmarkRules, dataset, scaleMetric, scaleRules } from "./citation-rules/benchmarks-modeles-ia";
import type { Connector, Rows } from "./connector";

const locales = ["fr", "en"] as const;
type Locale = typeof locales[number];
type Row = Rows[Locale][number];

export type ExpectedRow = {
  model: string; benchmark: string; source: string; sourceUrl: string; value: number; points?: boolean; lab?: boolean;
};

export function matchesSnapshot(row: Row, locale: Locale, expected: ExpectedRow) {
  const { model, benchmark, sourceUrl, value, points, lab } = expected;
  return row.model === model && row.label.includes(model) &&
    row.label.includes(benchmark + (benchmark.startsWith("ARC-AGI") ? " (" : ",")) &&
    row.kind === (points ? "index" : lab ? "lab" : "benchmark") && row.url === sourceUrl &&
    row.unit === (points ? (locale === "fr" ? "points (indice AA)" : "points (AA index)") : "%") &&
    row.valueInput === value && row.valueOutput === null;
}

type Rule = typeof benchmarkRules[number];

function benchmarkConnector(
  spec: Omit<Connector, "dataset" | "unit" | "extract">,
  rules: Rule[],
  agrees: (row: Row, locale: Locale, rule: Rule, index: number) => boolean,
): Connector {
  return {
    ...spec, dataset, unit: ["%", "%"],
    extract({ rows, read, hold }) {
      return rules.flatMap((rule, index) => {
        const html = read(rule.sourceUrl);
        const matches = [...html.matchAll(new RegExp(rule.extractor.source, rule.extractor.flags + "g"))];
        const value = Number(matches[0]?.[1]);
        if (matches.length !== 1 || !Number.isFinite(value) || value < 0 || value > 100) {
          hold(rule.key, "MISSING_OR_AMBIGUOUS_SCORE");
          return [];
        }
        if (!locales.every(locale => {
          const pair = rows[locale].filter(row => row.id === rule.id);
          return pair.length === 1 && matchesSnapshot(pair[0], locale, {
            ...rule, value, lab: rule.metric !== "benchmarks." + scaleMetric,
          }) && agrees(pair[0], locale, rule, index);
        })) {
          hold(rule.key, "EDITORIAL_MISMATCH");
          return [];
        }
        return [{ key: rule.key, related: [rule.id], name: [rule.model, rule.model] as [string, string],
          value, sources: [rule.sourceUrl] }];
      });
    },
  };
}

export const scaleFullHigh = benchmarkConnector({
  metric: "benchmarks." + scaleMetric,
  label: ["HLE-Diamond (Scale Labs, Full, effort high)", "HLE-Diamond (Scale Labs, Full, high effort)"],
  precision: 2,
  description: ["Classement Scale Labs, vue Full, effort high.", "Scale Labs leaderboard, Full view, high effort."],
}, scaleRules, (row, locale, _rule, index) => {
  const effort = locale === "fr" ? "effort high, rang " : "high effort, rank ";
  return row.label.endsWith(", " + effort + (index + 1));
});

export function labEffortMatches(row: Row, locale: Locale, rule: Rule) {
  return rule.id !== "bench-37" || row.label.endsWith(locale === "fr" ? "effort Xhigh" : "Xhigh effort");
}

export const benchmarkCandidates = [
  scaleFullHigh,
  ...Object.entries({
    terminal_bench_anthropic: ["Terminal-Bench 4.1 (Anthropic)", "Terminal-Bench 4.1 (Anthropic)"],
    frontier_code_anthropic_xhigh: ["FrontierCode 2.0 Main (Anthropic, effort Xhigh)", "FrontierCode 2.0 Main (Anthropic, Xhigh effort)"],
    terminal_bench_openai: ["Terminal-Bench 4.1 (OpenAI)", "Terminal-Bench 4.1 (OpenAI)"],
    vals_code_migration_openai: ["Vals Code Migration v1.1 (OpenAI)", "Vals Code Migration v1.1 (OpenAI)"],
    hle_diamond_google: ["HLE-Diamond (Google)", "HLE-Diamond (Google)"],
  } satisfies Record<string, Connector["label"]>).map(([suffix, label]) => {
    const metric = "benchmarks." + suffix;
    return benchmarkConnector({
      metric, label, precision: 1,
      description: ["Score publié dans l’annonce du modèle.", "Score published in the model announcement."],
    }, benchmarkRules.filter(rule => rule.metric === metric), labEffortMatches);
  }),
];
