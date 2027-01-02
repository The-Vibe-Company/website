import { readFileSync, writeFileSync } from "node:fs";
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

type ExpectedRow = {
  model: string; benchmark: string; source: string; sourceUrl: string; value: number; points?: boolean; lab?: boolean;
};

function matchesSnapshot(row: Row, locale: Locale, expected: ExpectedRow) {
  const { model, benchmark, sourceUrl, value, points, lab } = expected;
  return row.model === model && row.label.includes(model) &&
    row.label.includes(benchmark + (benchmark.startsWith("ARC-AGI") ? " (" : ",")) &&
    row.kind === (points ? "index" : lab ? "lab" : "benchmark") && row.url === sourceUrl &&
    row.unit === (points ? (locale === "fr" ? "points (indice AA)" : "points (AA index)") : "%") &&
    row.valueInput === value && row.valueOutput === null;
}

function matchesRow(row: Row, locale: Locale, expected: ExpectedRow) {
  const figure = row.figure.match(expected.points ? /^(\d+) points$/ :
    locale === "fr" ? /^(\d+(?:,\d+)?)\s+%$/ : /^(\d+(?:\.\d+)?)%$/);
  return matchesSnapshot(row, locale, expected) && row.source === expected.source &&
    !!figure && Number(figure[1].replace(",", ".")) === expected.value;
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

// Staged for an offline replay. The live registry requires this metric to be published.
export const scaleFullHigh = benchmarkConnector({
  metric: "benchmarks." + scaleMetric,
  label: ["HLE-Diamond (Scale Labs, Full, effort high)", "HLE-Diamond (Scale Labs, Full, high effort)"],
  precision: 2,
  description: ["Classement Scale Labs, vue Full, effort high.", "Scale Labs leaderboard, Full view, high effort."],
}, scaleRules, (row, locale, _rule, index) => {
  const effort = locale === "fr" ? "effort high, rang " : "high effort, rank ";
  return row.label.endsWith(", " + effort + (index + 1));
});

function labEffortMatches(row: Row, locale: Locale, rule: Rule) {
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

const publishedMetrics = {
  "benchmarks.aa_index": ["Artificial Analysis Intelligence Index", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 41]],
  "benchmarks.hle_diamond": ["HLE-Diamond", [11, 12, 13, 14, 15, 16, 42]],
  "benchmarks.terminal_bench": ["Terminal-Bench 4.1", [19, 20, 21, 22, 23, 24, 43]],
  "benchmarks.frontier_code": ["FrontierCode-AA 2.0", [25, 26, 27]],
  "benchmarks.arc_agi_2": ["ARC-AGI-2", [28, 29, 30, 31]],
  "benchmarks.arc_agi_3": ["ARC-AGI-3 Standard", [32, 33, 34]],
} as const;

const error = (identity: string, problem: string): never => { throw Error(identity + ": " + problem); };

const publicationFile = new URL("./benchmarks-modeles-ia.publication.json", import.meta.url);

function buildBenchmarkPublication(rows = benchmarkRows()) {
  const replayed = new Set<string>();
  const observations = benchmarkCandidates.flatMap(connector => {
    const { metric } = connector;
    const rules = benchmarkRules.filter(rule => rule.metric === metric);
    const pins = Object.fromEntries(rules.map(rule => [rule.sourceUrl, rule.archive]));
    const { facts, holds, proofs } = scan(connector, rows, pins);
    if (!rules.length || holds.length || facts.length !== rules.length) {
      error(metric, JSON.stringify(holds) + " or connector/citation count disagreement");
    }
    return rules.map(rule => {
      const fact = facts.find(candidate => candidate.key === rule.key);
      if (!fact || fact.value !== rule.value || fact.related?.length !== 1 ||
          fact.related[0] !== rule.id || fact.sources.length !== 1 || fact.sources[0] !== rule.sourceUrl) {
        return error(rule.id, "connector/citation disagreement");
      }
      if (replayed.has(rule.id)) error(rule.id, "duplicate candidate");
      replayed.add(rule.id);
      const [sourceUrl] = fact.sources;
      return { metric, key: fact.key, related: fact.related, value: fact.value, sourceUrl, archive: proofs[sourceUrl] };
    });
  });
  if (replayed.size !== benchmarkRules.length) error(dataset, "missing benchmark candidates");
  return JSON.stringify({ dataset, observations }, null, 2) + "\n";
}

function verifyBenchmarkPublication(rows = benchmarkRows()) {
  if (readFileSync(publicationFile, "utf8") !== buildBenchmarkPublication(rows)) {
    error(dataset, "page-local publication differs from archive replay");
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--write-publication") {
    writeFileSync(publicationFile, buildBenchmarkPublication());
  } else if (args.length === 0) {
    verifyBenchmarkPublication();
    console.log("[ok] benchmark publication matches archive replay");
  } else {
    throw Error("Expected no arguments or --write-publication");
  }
}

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
    const lab = rule.metric !== scaleFullHigh.metric;
    checkRow(rule.id, (row, locale) =>
      matchesRow(row, locale, { ...rule, lab }) && labEffortMatches(row, locale, rule) &&
      (lab || row.note.includes(locale === "fr" ? "vue Full, effort high" : "Full view, high effort")));
  }
  verifyBenchmarkPublication(rows);

  for (const locale of locales) {
    if (rows[locale].length !== seen.size || rows[locale].some(row => !seen.has(row.id))) {
      error(locale, "editorial inventory differs from the replay inventory");
    }
  }
  return { published: published.sort(), citationOnly: benchmarkRules.map(rule => rule.id), unlinked };
}
