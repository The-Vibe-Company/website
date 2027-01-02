import { readFileSync } from "node:fs";
import { benchmarkCandidates, labEffortMatches, matchesSnapshot, scaleFullHigh, type ExpectedRow } from "./benchmark-connectors";
import { benchmarkRules, dataset } from "./citation-rules/benchmarks-modeles-ia";
import { verifyCitationRules } from "./citations";
import { scan, type Rows } from "./connector";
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

function matchesRow(row: Row, locale: Locale, expected: ExpectedRow) {
  const figure = row.figure.match(expected.points ? /^(\d+) points$/ :
    locale === "fr" ? /^(\d+(?:,\d+)?)\s+%$/ : /^(\d+(?:\.\d+)?)%$/);
  return matchesSnapshot(row, locale, expected) && row.source === expected.source &&
    !!figure && Number(figure[1].replace(",", ".")) === expected.value;
}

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
    const lab = rule.metric !== scaleFullHigh.metric;
    checkRow(rule.id, (row, locale) =>
      matchesRow(row, locale, { ...rule, lab }) && labEffortMatches(row, locale, rule) &&
      (lab || row.note.includes(locale === "fr" ? "vue Full, effort high" : "Full view, high effort")));
  }
  const replayed = new Set<string>();
  for (const connector of benchmarkCandidates) {
    const rules = benchmarkRules.filter(rule => rule.metric === connector.metric);
    const group = state.groups.get(connector.metric);
    if (group?.dataset !== dataset || group.rows.size !== rules.length)
      error(connector.metric, "unexpected published scope");
    const pins = Object.fromEntries(rules.map(rule => [rule.sourceUrl, rule.archive]));
    const { facts, holds } = scan(connector, rows, pins);
    if (!rules.length || holds.length || facts.length !== rules.length ||
        rules.some(rule => !facts.some(fact => fact.key === rule.key && fact.value === rule.value &&
          fact.related?.length === 1 && fact.related[0] === rule.id &&
          fact.sources.length === 1 && fact.sources[0] === rule.sourceUrl))) {
      error(connector.metric, JSON.stringify(holds) + " or connector/citation disagreement");
    }
    for (const rule of rules) {
      if (replayed.has(rule.id)) error(rule.id, "duplicate candidate");
      const fact = group?.rows.get(rule.key);
      const proof = fact?.evidence[rule.sourceUrl];
      if (fact?.value !== rule.value || fact.related?.length !== 1 || fact.related[0] !== rule.id ||
          fact.sources.length !== 1 || fact.sources[0] !== rule.sourceUrl ||
          proof?.digest !== rule.archive.digest || proof.capturedAt !== rule.archive.capturedAt)
        error(rule.id, "published observation differs from pinned evidence");
      replayed.add(rule.id);
      published.push(rule.id);
    }
  }
  if (replayed.size !== benchmarkRules.length) error(dataset, "missing benchmark candidates");

  for (const locale of locales) {
    if (rows[locale].length !== seen.size || rows[locale].some(row => !seen.has(row.id))) {
      error(locale, "editorial inventory differs from the replay inventory");
    }
  }
  return { published: published.sort(), unlinked };
}
