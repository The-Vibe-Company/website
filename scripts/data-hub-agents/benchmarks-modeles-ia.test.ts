import { createHash } from "node:crypto";
import { expect, test } from "bun:test";
import { benchmarkCandidates, scaleFullHigh } from "./benchmark-connectors";
import { benchmarkRows, verifyBenchmarkPage } from "./benchmarks-modeles-ia";
import { benchmarkRules, scaleRules } from "./citation-rules/benchmarks-modeles-ia";
import { writeOrCheckBenchmarkEditions } from "./build-benchmarks-modeles-ia";
import { verifyCitationRules } from "./citations";
import { archive, editorial, scan } from "./connector";
import { registry, verifyObservations } from "./observations";

test("committed benchmark editions match the observation-backed build", () => {
  expect(() => writeOrCheckBenchmarkEditions(true)).not.toThrow();
});

test("all benchmark rows agree with offline evidence in French and English", () => {
  const report = verifyBenchmarkPage();
  expect(report.published).toHaveLength(43);
  expect(report.unlinked).toHaveLength(20);
  expect(report.published).toEqual(expect.arrayContaining([
    "bench-17", "bench-18", "bench-35", "bench-36", "bench-37", "bench-38", "bench-39", "bench-40",
  ]));
});

test("the six benchmark metrics are registered with published groups", () => {
  const metrics = [
    "benchmarks.hle_diamond_scale_full_high",
    "benchmarks.terminal_bench_anthropic",
    "benchmarks.frontier_code_anthropic_xhigh",
    "benchmarks.terminal_bench_openai",
    "benchmarks.vals_code_migration_openai",
    "benchmarks.hle_diamond_google",
  ];
  expect(benchmarkCandidates.map(connector => connector.metric)).toEqual(metrics);
  const { groups } = verifyObservations(undefined, true);
  for (const connector of benchmarkCandidates) {
    expect(registry.get(connector.metric)).toBe(connector);
    expect(groups.has(connector.metric)).toBeTrue();
  }
});

test("staged benchmark connectors replay against frozen editorial fields", () => {
  const rows = editorial("benchmarks-modeles-ia");
  expect(benchmarkCandidates).toHaveLength(6);
  for (const connector of benchmarkCandidates) {
    const rules = benchmarkRules.filter(rule => rule.metric === connector.metric);
    const pins = Object.fromEntries(rules.map(rule => [rule.sourceUrl, rule.archive]));
    const { facts, holds } = scan(connector, rows, pins);
    expect(holds).toEqual([]);
    expect(facts).toEqual(rules.map(rule => ({
      key: rule.key, value: rule.value, related: [rule.id],
      name: [rule.model, rule.model], sources: [rule.sourceUrl],
    })));
  }
});

test("changing a fixture or its expected value fails citation replay", () => {
  const rule = benchmarkRules[0];
  const otherFixture = benchmarkRules[1];
  expect(() => verifyCitationRules([{ ...rule, fixturePath: otherFixture.fixturePath }])).toThrow("fixture checksum");
  expect(() => verifyCitationRules([{ ...rule, sha256: createHash("sha256").update("72.40").digest("hex") }]))
    .toThrow("fixture checksum");
  expect(() => verifyCitationRules([{ ...rule, value: 72.41 }])).toThrow("extracted value mismatch");
});

test("editorial drift fails in either language for observation-backed and newly published rows", () => {
  const state = verifyObservations();
  for (const locale of ["fr", "en"] as const) {
    for (const id of ["bench-01", "bench-17", "bench-35"]) {
      for (const [field, value] of Object.entries({
        model: "different model", label: "different benchmark", url: "https://example.invalid",
        source: "different source", unit: "different unit", valueInput: 0, valueOutput: 0, figure: "0%",
      })) {
        const rows = benchmarkRows();
        Object.assign(rows[locale].find(row => row.id === id)!, { [field]: value });
        expect(() => verifyBenchmarkPage(rows, state)).toThrow(id + "/" + locale);
      }
    }
  }
});

test("Scale Labs requires Full, high effort, the right model, and rank", () => {
  const { sourceUrl, archive: pin } = scaleRules[0];
  const { body } = archive(sourceUrl, pin);
  for (const [from, to] of [
    [">Full</button>", ">Text Only</button>"],
    ['role="tab" aria-selected="true"', 'role="tab" aria-selected="false"'],
    ["Claude Fable 5.2 high</p>", "Claude Fable 5.2 max</p>"],
    ["Claude Fable 5.2 high</p>", "Claude Opus 5.6 high</p>"],
    ['text-white">1</span>', 'text-white">9</span>'],
    ['text-ink">72.40</span>', 'text-ink">72.41</span>'],
  ]) {
    const changed = body.replace(from, to);
    expect(changed).not.toBe(body);
    const holds: string[] = [];
    const facts = scaleFullHigh.extract({
      rows: benchmarkRows(), read: () => changed, hold: key => holds.push(key),
    });
    expect(facts.some(fact => fact.key === "bench-17")).toBeFalse();
    expect(holds).toContain("bench-17");
  }
});

test("Scale Labs rejects a conflicting effort in either displayed label", () => {
  const { sourceUrl, archive: pin } = scaleRules[0];
  const { body } = archive(sourceUrl, pin);
  for (const locale of ["fr", "en"] as const) {
    const rows = benchmarkRows();
    const row = rows[locale].find(row => row.id === "bench-17")!;
    row.label = row.label.replace("high", "max");
    const holds: string[] = [];
    const facts = scaleFullHigh.extract({
      rows, read: () => body, hold: key => holds.push(key),
    });
    expect(holds).toEqual(["bench-17"]);
    expect(facts.map(fact => fact.key)).toEqual(["bench-18"]);
  }
});
