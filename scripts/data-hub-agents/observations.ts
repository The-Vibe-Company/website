import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual as same } from "node:util";
import { batchBytes, readRevisions, revisionPattern, hash } from "../../src/lib/enterprise-series-store";
import {
  addPublication,
  observationsDir,
  type Groups,
  type Group,
} from "../../src/lib/observation-store";
import { isMoney, keyPattern, validValue, type Fact, type Publication, type Proof } from "../../src/lib/observations";
import { DATA_HUBS } from "../../src/lib/site";
import { editorial, scan, type Rows } from "./connector";
import { connectors as studies } from "./studies";
import { connectors as market } from "./market";
import { connectors as subscriptions } from "./subscriptions";
import { connectors as models } from "./models";
import { connectors as stagedPricing } from "./pricing";
import { connectors as coding } from "./coding";
import { benchmarkCandidates as stagedBenchmarks } from "./benchmark-connectors";

// Staged metrics are registered before their first publication. Only published metrics
// are required to have a journal group.
const published = [...market, ...models, ...studies];
const all = [...published, ...stagedPricing, ...subscriptions, ...coding, ...stagedBenchmarks];
export const registry = new Map(all.map((c) => [c.metric, c]));
export const measures = all.map(({ extract, ...spec }) => {
  void extract;
  return spec;
});
const datasets = DATA_HUBS.fr.pages.map((p) => p.id);
if (
  registry.size !== all.length ||
  all.some((c) => !datasets.includes(c.dataset) || !keyPattern.test(c.metric))
)
  throw Error("Duplicate or unknown connector");

export const schema = {
  type: "object",
  additionalProperties: false,
  required: ["v", "dataset", "metric", "key", "expected"],
  properties: {
    v: { const: 2 },
    dataset: { enum: datasets },
    metric: { enum: [...registry.keys()] },
    key: { type: "string", pattern: keyPattern.source },
    expected: { type: ["null", "string"], pattern: revisionPattern.source },
  },
  oneOf: datasets.map((dataset) => ({
    properties: {
      dataset: { const: dataset },
      metric: { enum: all.filter((c) => c.dataset === dataset).map((c) => c.metric) },
    },
  })),
};
type Request = { v: 2; dataset: string; metric: string; key: string; expected: string | null };
function valid(r: Request) {
  return (
    r?.v === 2 &&
    Object.keys(r).length === 5 &&
    typeof r.dataset === "string" &&
    registry.get(r.metric)?.dataset === r.dataset &&
    typeof r.key === "string" &&
    keyPattern.test(r.key) &&
    (r.expected === null || (typeof r.expected === "string" && revisionPattern.test(r.expected)))
  );
}

type Snapshot = { ref: string; rows: Rows };
type State = { prior: string[]; groups: Groups; inputs: Map<string, Snapshot> };
const encode = (input: unknown) => JSON.stringify(input) + "\n";
function snapshot(state: State, dataset: string, frozen?: Publication) {
  if (!frozen) return editorial(dataset);
  const input = frozen.context[dataset];
  if (typeof input !== "string") return input as Rows;
  const previous = state.inputs.get(dataset);
  if (!previous || input !== previous.ref) throw Error("Unknown editorial snapshot");
  return previous.rows;
}

// Keep the measurement configuration stable. The blended-cost caption also
// reports an independently verified score which can change for the same model.
function identity(metric: string, fact: Fact) {
  const name = metric === "models.blended_usd"
    ? fact.name.map((name) => name.replace(/ · \d+(?:\.\d+)? pts$/, ""))
    : fact.name;
  // The amount can change with new evidence. Changing its tax basis or
  // currency would make the new reading incomparable with its predecessor.
  if (!isMoney(fact.value)) return name;
  const { fr, en } = fact.value;
  return { name, fr: [fr.currency, fr.tax], en: [en.currency, en.tax] };
}
function change(
  metric: string,
  group: Group | undefined,
  fact: Fact,
  proofs: Record<string, Proof>,
  expected: string | null,
) {
  const connector = registry.get(metric)!;
  if (group && (group.valueType ?? "number") !== (connector.valueType ?? "number")) return "HOLD_IDENTITY";
  const before = group?.rows.get(fact.key);
  if (!before) return expected === null ? "ADD" : "REBASE";
  const { batch, evidence, ...old } = before;
  if (same(old, fact)) return "UNCHANGED";
  if (batch !== expected) return "REBASE";
  // A changed identity or source needs a reviewed connector migration. A
  // revision must have newer primary evidence and cannot roll any input back.
  if (
    !same(identity(metric, old), identity(metric, fact)) ||
    !same(old.sources, fact.sources) ||
    old.year !== fact.year ||
    !same(old.related, fact.related)
  )
    return "HOLD_IDENTITY";
  const times = fact.sources.map(
    (url) => Date.parse(proofs[url].capturedAt) - Date.parse(evidence[url].capturedAt),
  );
  if (times.some((n) => n < 0) || !times.some((n) => n > 0)) return "HOLD_REVISION";
  return "UPDATE";
}

type Decision = {
  number: number;
  key?: string;
  metric?: string;
  status: string;
  value?: Fact["value"];
  revision?: string | null;
};
export function plan(state: State, requests: Request[], frozen?: Publication) {
  const decisions: Decision[] = [];
  const selected = new Map<string, Map<string, Fact>>();
  const inputs = new Map<string, Rows>();
  const scans = new Map<
    string,
    { facts: Map<string, Fact>; proofs: Record<string, Proof>; holds: Map<string, string> }
  >();
  for (const [i, r] of requests.entries()) {
    const number = i + 1;
    if (!valid(r)) {
      decisions.push({ number, status: "REJECT_SCHEMA" });
      continue;
    }
    const { metric, key, dataset, expected } = r;
    let input = scans.get(metric);
    if (!input) {
      if (!inputs.has(dataset)) inputs.set(dataset, snapshot(state, dataset, frozen));
      let scanned;
      try {
        scanned = scan(registry.get(metric)!, inputs.get(dataset), frozen?.proofs);
      } catch (error) {
        if (frozen) throw error;
        decisions.push({ number, metric, key, status: "UNAVAILABLE" });
        continue;
      }
      const { facts, proofs, holds } = scanned;
      input = {
        facts: new Map(facts.map((f) => [f.key, f])),
        proofs,
        holds: new Map(holds.map((h) => [h.key, h.reason])),
      };
      scans.set(metric, input);
    }
    const before = state.groups.get(metric)?.rows.get(key);
    const fact = input.facts.get(key);
    const status = !fact
      ? (input.holds.get(key) ?? "MISSING")
      : selected.get(metric)?.has(key)
        ? "DUPLICATE"
        : change(metric, state.groups.get(metric), fact, input.proofs, expected);
    decisions.push({ number, metric, key, status, value: fact?.value, revision: before?.batch ?? null });
    if (fact && (status === "ADD" || status === "UPDATE")) {
      if (!selected.has(metric)) selected.set(metric, new Map());
      selected.get(metric)!.set(key, fact);
    }
  }
  const pub: Publication = { v: 2, parent: state.prior.at(-1) ?? null, proofs: {}, context: {}, changes: [] };
  for (const spec of measures) {
    const chosen = selected.get(spec.metric);
    if (!chosen) continue;
    const { dataset } = spec;
    const earlier = state.inputs.get(dataset),
      rows = inputs.get(dataset)!;
    pub.context[dataset] = earlier && same(rows, earlier.rows) ? earlier.ref : rows;
    Object.assign(pub.proofs, scans.get(spec.metric)!.proofs);
    pub.changes.push({ ...spec, facts: [...chosen.keys()].sort().map((key) => chosen.get(key)!) });
  }
  const raw = pub.changes.length ? encode(pub) : null;
  if (raw && Buffer.byteLength(raw) > 2 * 1024 * 1024) throw Error("Split requests into smaller batches");
  return { decisions, raw };
}

export function* discover(state: State, filter?: string) {
  if (filter && !datasets.includes(filter)) throw Error("Unknown dataset " + filter);
  for (const connector of all) {
    const { dataset, metric } = connector;
    if (filter && dataset !== filter) continue;
    const published = state.groups.get(metric)?.rows;
    const report = (key: string, status: string) =>
      console.error(JSON.stringify({ dataset, metric, key, status }));
    let input;
    try {
      input = scan(connector);
    } catch {
      report("*", "UNAVAILABLE");
      continue;
    }
    const seen = new Set<string>();
    for (const { key, reason } of input.holds) {
      seen.add(key);
      report(key, reason);
    }
    for (const fact of input.facts) {
      const { key } = fact;
      seen.add(key);
      const old = published?.get(key);
      const expected = old?.batch ?? null;
      const status = change(metric, state.groups.get(metric), fact, input.proofs, expected);
      if (status === "ADD" || status === "UPDATE") yield { v: 2 as const, dataset, metric, key, expected };
      else if (status !== "UNCHANGED") report(key, status);
    }
    for (const key of published?.keys() ?? []) if (!seen.has(key)) report(key, "MISSING");
  }
}

// Reconstruct the exact NDJSON request from each immutable delta. Only the
// extractor, never the serialized change, is allowed to supply a value.
export function replayObservation(state: State, ref: string, raw: string, trustedHistory: boolean) {
  if (hash(raw) !== ref) throw Error("CHECKSUM_MISMATCH");
  const pub: Publication = JSON.parse(raw);
  for (const measure of pub.changes) {
    const connector = registry.get(measure.metric);
    if (
      !connector ||
      (measure.valueType ?? "number") !== (connector.valueType ?? "number") ||
      measure.facts.some(({ value }) => !validValue(connector, value))
    )
      throw Error("INVALID_OBSERVATION_VALUE");
  }
  const requests = pub.changes.flatMap(({ dataset, metric, facts }) =>
    facts.map(({ key }) => ({
      v: 2 as const,
      dataset,
      metric,
      key,
      expected: state.groups.get(metric)?.rows.get(key)?.batch ?? null,
    })),
  );
  if (plan(state, requests, trustedHistory ? pub : undefined).raw !== raw)
    throw Error("Noncanonical or unverified observations " + ref);
  for (const [dataset, input] of Object.entries(pub.context))
    if (typeof input !== "string") state.inputs.set(dataset, { ref, rows: input as Rows });
  addPublication(state.groups, pub, ref);
  state.prior.push(ref);
}

export function verifyObservations(dir = observationsDir, strict = false) {
  const state: State = { prior: [], groups: new Map(), inputs: new Map() };
  const versions = readRevisions(dir);
  for (const ref of versions) {
    replayObservation(state, ref, batchBytes(ref, dir), true);
  }
  if (strict) {
    if (
      readdirSync(dir).length !== versions.length + 1 ||
      readFileSync(join(dir, "index.json"), "utf8") !== encode(versions)
    )
      throw Error("Orphaned or noncanonical observation files");
    for (const locale of ["fr", "en"] as const)
      for (const { id } of DATA_HUBS[locale].pages) {
        if (![...state.groups.values()].some((g) => g.dataset === id && g.rows.size))
          throw Error("No observations for " + id);
      }
    for (const connector of [...subscriptions, ...coding]) {
      if (!state.groups.has(connector.metric) && !scan(connector).facts.length)
        throw Error("No verified candidate for " + connector.metric);
    }
    for (const { metric } of published) if (!state.groups.has(metric)) throw Error("Unpublished metric " + metric);
  }
  return state;
}
