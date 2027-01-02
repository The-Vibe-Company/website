import { expect, test } from "bun:test";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { gunzipSync } from "node:zlib";
import { GET } from "../../src/app/api/data-series/observations/route";
import { hash, batchBytes, readRevisions } from "../../src/lib/enterprise-series-store";
import { observationsDir, readObservations, selectView } from "../../src/lib/observation-store";
import type { FactValue, Measure, Publication } from "../../src/lib/observations";
import { measures, plan, registry, replayObservation, verifyObservations } from "./observations";
import { publishBatch } from "./agent";
import { confirm } from "./confirm";
import { Journal } from "./journal";
import { recheck } from "./recheck";

const release = readRevisions(observationsDir)[0];
const raw = batchBytes(release, observationsDir);
const first: Publication = JSON.parse(raw);
function blank() {
  return { groups: new Map(), prior: [], inputs: new Map() };
}
const requests = first.changes.flatMap(({ dataset, metric, facts }) =>
  facts.map(({ key }) => ({
    v: 2 as const,
    dataset,
    metric,
    key,
    expected: null,
  })),
);
test("a bot can rebuild all nine datasets without passing a single value or URL", () => {
  const { raw: rebuilt, decisions } = plan(blank(), [...requests].reverse(), first);
  expect(new Set(requests.map((r) => r.dataset)).size).toBe(9);
  expect(decisions.every((d) => d.status === "ADD")).toBe(true);
  expect(rebuilt).toBe(raw);
});
test("one request cannot inject a value, cross a dataset or replace a competing revision", () => {
  const r = requests[0],
    invalid = [
      { ...r, value: 42 },
      { ...r, url: "https://example.com" },
      { ...r, expected: "0" },
      { ...r, dataset: "coding-agents" },
      { ...r, metric: "missing" },
      { ...r, key: "../bad" },
    ];
  const result = plan(
    blank(),
    [...invalid, { ...r, key: "unobserved" }, { ...r, expected: hash("elsewhere") }, r, r],
    first,
  );
  expect(result.decisions.map((d) => d.status)).toEqual([
    ...invalid.map(() => "REJECT_SCHEMA"),
    "MISSING",
    "REBASE",
    "ADD",
    "DUPLICATE",
  ]);
  expect(JSON.parse(result.raw!).changes[0].facts.length).toBe(1);
});

test("appends are atomic and prior citations survive newer publications", () => {
  const root = mkdtempSync(join(tmpdir(), "obs-"));
  const dir = join(root, "store");
  const journal = join(root, "worker.sqlite");
  try {
    mkdirSync(dir);
    writeFileSync(join(dir, "index.json"), "[]\n");
    const initial = plan(blank(), [requests[0]], first);
    const ref = publishBatch(dir, journal, [], initial.raw!);
    expect(() => publishBatch(dir, journal, [], initial.raw!)).toThrow("Manifest advanced");
    const state = verifyObservations(dir);
    const again = plan(state, [requests[0]], first);
    expect(again.raw).toBeNull();
    expect(again.decisions[0].status).toBe("UNCHANGED");
    const delta = plan(state, [requests[1]], first);
    expect(JSON.parse(delta.raw!).context[requests[0].dataset]).toBe(ref);
    const head = publishBatch(dir, journal, [ref], delta.raw!);
    expect(verifyObservations(dir).prior).toEqual([ref, head]);
    const query = { metric: requests[0].metric, dataset: requests[0].dataset };
    expect(selectView(readObservations(ref, dir)!, "fr", { ...query, edition: ref })?.total).toBe(1);
    expect(selectView(readObservations(head, dir)!, "en", { ...query, edition: head })?.total).toBe(2);
    const published = state.groups.get(query.metric)!.rows.get(requests[0].key)!;
    if (typeof published.value !== "number") throw Error("Expected numeric price");
    published.value += 1;
    const pending = { ...requests[0], expected: ref };
    expect(plan(state, [requests[0], pending], first).decisions.map((d) => d.status)).toEqual([
      "REBASE",
      "HOLD_REVISION",
    ]);
    published.evidence[published.sources[0]].capturedAt = "2000-01-01T00:00:00Z";
    expect(plan(state, [pending], first).decisions[0].status).toBe("UPDATE");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the deployment worker verifies the v2 receipt at the correct public endpoint", async () => {
  const journal = new Journal(":memory:");
  try {
    journal.observe(release, raw);
    const pr = { ref: release, head: "a".repeat(40), pr: 123 };
    journal.reconcile({ ...pr, event: "pr", revision: 0 });
    journal.reconcile({ ...pr, event: "merged", revision: 1, merge: "b".repeat(40) });
    const results = await Array.fromAsync(
      confirm(journal, async (url) => {
        expect(new URL(url).pathname).toBe("/api/data-series/observations");
        return GET(new Request(url));
      }),
    );
    expect(results[0]).toMatchObject({ ref: release, state: "published" });
  } finally {
    journal.close();
  }
});

test("an independent read must still yield the proposed observation", async () => {
  const sample = requests.find((r) => r.metric === "pricing.input_usd" && r.key === "deepseek-v4-pro")!;
  const pub = JSON.parse(plan(blank(), [sample], first).raw!);
  const url = pub.changes[0].facts[0].sources[0];
  const dir = join("data-archive/sources", hash(url));
  const meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8"));
  const source = [meta, ...meta.history].find((c) => c.content_sha256 === first.proofs[url].digest);
  const html = gunzipSync(readFileSync(join(dir, source.file))).toString();
  expect(await recheck(pub, async () => html)).toBe(1);
  await expect(recheck(pub, async () => "")).rejects.toThrow("Changed observation");
  pub.changes[0].facts[0].value++;
  await expect(recheck(pub, async () => html)).rejects.toThrow("Changed observation");
});

test("50,000 synthetic rows stay on the server and a deep page still has eight rows", () => {
  const dir = mkdtempSync(join(tmpdir(), "obs-scale-"));
  try {
    const measure = first.changes[0],
      template = measure.facts[0];
    const refs: string[] = [];
    for (let offset = 0; offset < 50000; offset += 5000) {
      const facts = Array.from({ length: 5000 }, (_, i) => ({
        ...template,
        key: "example-" + (i + offset),
        value: i + offset,
      }));
      const payload =
        JSON.stringify({
          ...first,
          parent: refs.at(-1) ?? null,
          context: {},
          changes: [{ ...measure, facts }],
        }) + "\n";
      const ref = hash(payload);
      writeFileSync(join(dir, ref + ".json"), payload);
      refs.push(ref);
    }
    writeFileSync(join(dir, "index.json"), JSON.stringify(refs) + "\n");
    const collection = readObservations(undefined, dir)!;
    const query = { edition: collection.edition, dataset: measure.dataset, metric: measure.metric };
    const view = selectView(collection, "fr", { ...query, page: 6250 })!;
    expect(view.total).toBe(50000);
    expect(view.rows).toHaveLength(8);
    expect(view.rows.at(-1)?.key).toBe("example-0");
    expect(JSON.stringify(view).length).toBeLessThan(16000);
    expect(selectView(collection, "en", { ...query, q: "example-49999" })?.total).toBe(1);
    expect(selectView(collection, "en", { ...query, key: "example-23000" })?.rows[0].value).toBe(23000);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the same model URL cannot silently change the benchmark effort", () => {
  const request = requests.find((r) => r.metric === "benchmarks.aa_index" && r.key === "kimi-k3-1-pro")!;
  const state = blank();
  const group = first.changes.find((g) => g.metric === request.metric)!;
  const fact = group.facts.find((f) => f.key === request.key)!;
  const prior = {
    ...fact,
    name: fact.name.map((n) => n.replace("(Max)", "(High)")),
    batch: release,
    evidence: { [fact.sources[0]]: { ...first.proofs[fact.sources[0]], capturedAt: "2000-01-01T00:00:00Z" } },
  };
  state.groups.set(request.metric, { ...group, rows: new Map([[fact.key, prior]]) });
  const result = plan(state, [{ ...request, expected: release }], first);
  expect(result.decisions[0].status).toBe("HOLD_IDENTITY");
  expect(result.raw).toBeNull();
});

test("v2 queues can plan and apply without a Eurostat store", () => {
  const dir = mkdtempSync(join(tmpdir(), "obs-v2-only-"));
  try {
    const store = join(dir, "content/data-series/observations");
    mkdirSync(store, { recursive: true });
    writeFileSync(join(store, "index.json"), "[]\n");
    const request = requests[0];
    const datasetDir = join(dir, "content/data", request.dataset);
    mkdirSync(datasetDir, { recursive: true });
    const inputs = first.context[request.dataset] as Record<string, unknown>;
    for (const locale of ["fr", "en"]) {
      writeFileSync(
        join(datasetDir, locale + ".json"),
        JSON.stringify({ chapters: [{ stats: inputs[locale] }] }),
      );
    }
    const url = first.changes[0].facts[0].sources[0];
    const folder = join("data-archive/sources", hash(url));
    const meta = JSON.parse(readFileSync(join(folder, "meta.json"), "utf8"));
    const capture = [meta, ...meta.history].find((c) => c.content_sha256 === first.proofs[url].digest);
    mkdirSync(join(dir, folder), { recursive: true });
    copyFileSync(join(folder, capture.file), join(dir, folder, capture.file));
    writeFileSync(join(dir, folder, "meta.json"), JSON.stringify({ ...capture, history: [] }));
    const line = JSON.stringify(request);
    for (const flags of [["--plan"], ["--apply", join(dir, "worker.sqlite")]]) {
      const result = Bun.spawnSync([process.execPath, join(import.meta.dir, "agent.ts"), ...flags], {
        cwd: dir,
        stdin: Buffer.from(line),
      });
      expect(result.exitCode, result.stderr.toString()).toBe(0);
      expect(JSON.parse(result.stdout.toString()).status).toBe("ADD");
    }
    expect(readRevisions(store)).toHaveLength(1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("text and price connectors replay both languages and hold changes to measurement identity", async () => {
  const source = first.changes[0].facts[0].sources[0];
  const metric = "fixture.localized";
  const request = { ...requests[0], key: "fixture", metric };
  const price = (usd: number, tax: "ttc" | "ht" = "ttc"): FactValue => ({
    fr: { value: 24, currency: "EUR", tax }, en: { value: usd, currency: "USD", tax: undefined },
  });
  const cases: [Measure["valueType"], FactValue, FactValue, FactValue][] = [
    ["text", "MIT", "Apache 2.0", "  "],
    ["text", ["Propriétaire", "Proprietary"], ["Propriétaire", "Commercial"], ["MIT", " "]],
    ["localized_money", price(20), price(21), price(Infinity)],
  ];
  for (const [valueType, initial, updated, invalid] of cases) {
    const spec: Measure = {
      metric, dataset: request.dataset, valueType, precision: 2,
      label: ["Test", "Test"], unit: ["", ""], description: ["Test", "Test"],
    };
    let value = initial;
    registry.set(metric, {
      ...spec,
      extract({ read }) {
        read(source);
        return [{ key: request.key, name: ["Test", "Test"], sources: [source], value }];
      },
    });
    measures.push(spec);
    try {
      const state = blank();
      const added = plan(state, [request], first);
      expect(added.decisions[0]).toMatchObject({ status: "ADD", value: JSON.parse(JSON.stringify(value)) });
      expect(await recheck(JSON.parse(added.raw!), async () => "local fixture")).toBe(1);
      const ref = hash(added.raw!);
      replayObservation(state, ref, added.raw!, true);
      const next = { ...request, expected: ref };
      const decide = () => plan(state, [next], first).decisions[0].status;
      expect(decide()).toBe("UNCHANGED");
      const forged = JSON.parse(added.raw!);
      forged.changes[0].facts[0].value = updated;
      const bytes = JSON.stringify(forged) + "\n";
      expect(() => replayObservation(blank(), hash(bytes), bytes, true)).toThrow("Noncanonical");
      value = invalid;
      expect(() => decide()).toThrow("Invalid observation");
      value = updated;
      expect(decide()).toBe("HOLD_REVISION");
      const group = state.groups.get(metric);
      const prior = group.rows.get(request.key);
      prior.evidence[source].capturedAt = "2000-01-01T00:00:00Z";
      expect(decide()).toBe("UPDATE");
      prior.name = ["Autre", "Other"];
      expect(decide()).toBe("HOLD_IDENTITY");
      prior.name = ["Test", "Test"];
      if (valueType === "localized_money") {
        value = { fr: { value: 24, currency: "EUR", tax: "ttc" }, en: { value: 20, currency: "USD", tax: "excl" } };
        expect(decide()).toBe("HOLD_IDENTITY");
        value = price(20, "ht");
        expect(decide()).toBe("HOLD_IDENTITY");
      }
      value = updated;
      const delta = plan(state, [next], first).raw!;
      replayObservation(state, hash(delta), delta, true);
      expect(decide()).toBe("UNCHANGED");
      state.groups.get(metric).valueType = "number";
      expect(decide()).toBe("HOLD_IDENTITY");
    } finally {
      registry.delete(metric);
      measures.pop();
    }
  }
});
