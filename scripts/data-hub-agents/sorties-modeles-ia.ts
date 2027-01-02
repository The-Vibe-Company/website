import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { hash } from "../../src/lib/enterprise-series-store";
import { gapInDays } from "../../src/lib/observation-derived";
import { editorial } from "./connector";
import { verifyObservations } from "./observations";
import rules from "./citation-rules/sorties-modeles-ia/rules.json";
import statusEntries from "./citation-rules/sorties-modeles-ia/status.json";

type Rule = (typeof rules)[number];
type Capture = {
  original_url: string;
  final_url: string;
  http_status: number;
  file: string;
  content_sha256: string;
  captured_at: string;
  archive_url?: string;
  archive_urls?: string[];
};

const dataset = "sorties-modeles-ia";
const locales = ["fr", "en"] as const;
const fixtureDir = join(import.meta.dir, "citation-rules", dataset);
const status = statusEntries as { id: string; category: "blocked" | "D"; displayed: number; replayed: number | null }[];
const decoder = new TextDecoder("utf-8", { fatal: true });

function requireEvidence(condition: unknown, message: string): asserts condition {
  if (!condition) throw Error(message);
}

export function isoDate(value: number) {
  const digits = String(value);
  requireEvidence(/^\d{8}$/.test(digits), "Invalid release date " + value);
  return digits.slice(0, 4) + "-" + digits.slice(4, 6) + "-" + digits.slice(6);
}

function dateValue(raw: string) {
  const date = /^\d{4}-\d\d-\d\d$/.test(raw) ? raw : new Date(raw + " UTC").toISOString().slice(0, 10);
  gapInDays(date, date); // Validate the calendar components.
  return Number(date.replaceAll("-", ""));
}

export function releaseRuleCapture(rule: Rule): Buffer {
  const { key, sourceUrl, finalUrl, archiveUrl, capturedAt, digest } = rule;
  const replayTarget = archiveUrl.match(/^https:\/\/web\.archive\.org\/web\/\d{14}\/(https:\/\/.+)$/)?.[1];
  requireEvidence(/^[\w-]+$/.test(key) && replayTarget &&
    [sourceUrl, finalUrl].some(url => url === archiveUrl || url.split("#", 1)[0] === replayTarget), key + ": invalid evidence reference");
  const dir = join("data-archive/sources", hash(sourceUrl));
  const meta: Capture & { history: Capture[] } = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8"));
  const capture = [meta, ...meta.history].find(c => c.content_sha256 === digest && c.captured_at === capturedAt);
  // These page-specific pins record exact publisher redirects from the archive.
  requireEvidence(capture && capture.original_url === sourceUrl && capture.final_url === finalUrl &&
    capture.http_status === 200 && /^\d{4}-\d\d-\d\d(?:-\d{3})?\.html\.gz$/.test(capture.file),
    key + ": invalid pinned capture");
  const recordedReplays = [capture.archive_url, ...(capture.archive_urls ?? [])].filter(Boolean);
  // A discovery link for a live capture is separate from the capture's own provenance.
  const replayRecorded = sourceUrl === archiveUrl || recordedReplays.includes(archiveUrl);
  requireEvidence(rule.separatePublicReplay ? recordedReplays.length === 0 && !replayRecorded : replayRecorded,
    key + ": public replay provenance mismatch");
  const body = gunzipSync(readFileSync(join(dir, capture.file)), { maxOutputLength: 32 * 1024 * 1024 });
  requireEvidence(hash(body) === digest, key + ": capture mismatch");
  return body;
}

export function replayReleaseRule(rule: Rule): number[] {
  const { key, sha256, fields } = rule;
  const body = releaseRuleCapture(rule);
  const fixture = readFileSync(join(fixtureDir, key + ".txt"));
  requireEvidence(hash(fixture) === sha256 && fixture.length && body.includes(fixture),
    key + ": capture or fixture mismatch");
  const text = decoder.decode(fixture);
  return fields.map(field => {
    const matches = [...text.matchAll(new RegExp(field, "g"))];
    const raw = matches[0]?.[1];
    requireEvidence(matches.length === 1 && raw, key + ": ambiguous or missing value");
    if (/^\d+[KM]$/.test(raw)) return Number(raw.slice(0, -1)) * (raw.endsWith("M") ? 1_000_000 : 1_000);
    return dateValue(raw);
  });
}

export const gaps = {
  "rel-27": [["gpt-6-2", "rel-18"], ["gpt-6-1-sol", "gpt-6-2"]],
  "rel-28": [["rel-09", "rel-17"], ["rel-16", "rel-17"]],
  "rel-29": [["rel-13", "rel-19"], ["rel-05", "rel-13"]],
  "rel-30": [["rel-23", "rel-26"]],
} as const;

export function replayReleaseEvidence() {
  const rows = editorial(dataset);
  const published = verifyObservations().groups.get("releases.announcement");
  requireEvidence(published?.dataset === dataset, "Missing published releases");
  const values = new Map<string, number[]>();
  const sources = new Map<string, string>();
  const observationIds = new Set<string>();
  function add(key: string, numbers: number[]) {
    requireEvidence(!values.has(key) && (numbers.length === 1 || numbers.length === 2), key + ": invalid replay values");
    values.set(key, numbers);
  }
  for (const fact of published.rows.values()) {
    requireEvidence(typeof fact.value === "number" && fact.related?.length === 1, fact.key + ": invalid published release");
    const [id] = fact.related;
    add(id, [fact.value]);
    observationIds.add(id);
    const source = fact.sources[0];
    requireEvidence(fact.sources.length === 1 && source, id + ": ambiguous release source");
    sources.set(id, source);
    for (const [index, locale] of locales.entries()) {
      const row = rows[locale].find(r => r.id === id);
      requireEvidence(row && row.model === fact.name[index] && fact.sources.includes(row.url),
        locale + " " + id + ": published observation identity mismatch");
    }
  }
  for (const rule of rules) {
    add(rule.key, replayReleaseRule(rule));
    sources.set(rule.key, rule.editorialUrl ?? rule.sourceUrl);
    if (rule.key.startsWith("rel-")) {
      for (const locale of locales) {
        const row = rows[locale].find(item => item.id === rule.key);
        requireEvidence(row?.url === (rule.editorialUrl ?? rule.sourceUrl),
          locale + " " + rule.key + ": editorial source changed");
      }
    }
  }

  function date(key: string) {
    const numbers = values.get(key);
    requireEvidence(numbers?.length === 1, key + ": missing date dependency");
    return isoDate(numbers[0]);
  }
  for (const [key, pairs] of Object.entries(gaps)) {
    add(key, pairs.map(([from, to]) => gapInDays(date(from), date(to))));
    const source = sources.get(pairs[0][1]);
    requireEvidence(source, key + ": missing gap source");
    sources.set(key, source);
  }

  const results = {} as Record<(typeof locales)[number], Record<string, string[]>>;
  for (const locale of locales) {
    const groups = { observations: [] as string[], citations: [] as string[], derived: [] as string[],
      blocked: [] as string[], D: [] as string[] };
    const ids = new Set<string>();
    for (const row of rows[locale]) {
      const { id, valueInput, valueOutput } = row;
      requireEvidence(!ids.has(id), locale + " " + id + ": duplicate row");
      ids.add(id);
      const numbers = values.get(id);
      const missing = status.find(item => item.id === id);
      if (missing) {
        requireEvidence(valueInput === missing.displayed && valueOutput === null &&
          (numbers?.[0] ?? null) === missing.replayed, locale + " " + id + ": status needs review");
        groups[missing.category === "blocked" ? "blocked" : "D"].push(id);
        continue;
      }
      requireEvidence(numbers && valueInput === numbers[0] && valueOutput === (numbers[1] ?? null),
        locale + " " + id + ": editorial values differ from replay");
      const group = observationIds.has(id) ? "observations" : Object.hasOwn(gaps, id) ? "derived" : "citations";
      groups[group].push(id);
    }
    requireEvidence(ids.size === 73 && [...values.keys()].every(id => ids.has(id) || id === "gpt-6-1-sol" || id === "gpt-6-2"),
      locale + ": release inventory changed");
    requireEvidence(status.every(item => ids.has(item.id)), locale + ": unknown status row");
    results[locale] = Object.fromEntries(Object.entries(groups).map(([key, entries]) => [key, entries.sort()]));
  }
  return { results, values, sources };
}

export function verifyReleaseReplay() {
  return replayReleaseEvidence().results;
}

if (import.meta.main) console.log(JSON.stringify(verifyReleaseReplay(), null, 2));
