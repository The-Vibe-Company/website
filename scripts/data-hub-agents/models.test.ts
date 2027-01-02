import { expect, test } from "bun:test";
import { batchBytes, readRevisions } from "../../src/lib/enterprise-series-store";
import { observationsDir } from "../../src/lib/observation-store";
import type { Publication } from "../../src/lib/observations";
import { scan, type Rows } from "./connector";
import { connectors } from "./models";

// Use the original publication's evidence. Routine bot refreshes must not require test edits.
const first: Publication = JSON.parse(batchBytes(readRevisions(observationsDir)[0], observationsDir));

function run(metric: string, change?: (html: string) => string, edit?: (rows: Rows) => void) {
  const connector = connectors.find(item => item.metric === metric)!;
  const rows = structuredClone(first.context[connector.dataset] as Rows);
  edit?.(rows);
  return scan({
    ...connector,
    extract(ctx) {
      return connector.extract({ ...ctx, read(url) {
        const html = ctx.read(url);
        return change ? change(html) : html;
      } });
    },
  }, rows, first.proofs);
}

test("AA discovers additional measured results without copying the linked figure", () => {
  const { facts, holds } = run("benchmarks.aa_index");
  expect(holds).toEqual([]);
  expect(facts.find(f => f.key === "claude-opus-5-6")).toMatchObject({
    name: ["Claude Opus 5.6 (Max, Default Fallback)", "Claude Opus 5.6 (Max, Default Fallback)"],
    value: 65, related: ["bench-01"],
  });
  // Only a Terminal-Bench result existed for this model in the first editorial snapshot.
  expect(facts.find(f => f.key === "kimi-k3-1-pro")).toMatchObject({ value: 43, related: [] });
  expect(run("benchmarks.terminal_bench").facts.find(f => f.key === "kimi-k3-1-pro")?.value).toBe(69.2);
  expect(run("benchmarks.frontier_code").facts.find(f => f.key === "claude-opus-5-6")?.value).toBe(50.9);
});

test("AA rejects a changed effort, edition, ambiguous result and mismatching translation", () => {
  const key = "claude-opus-5-6";
  const metric = "benchmarks.hle_diamond";
  for (const change of [
    (s: string) => s.replaceAll("v5.1.1 incorporates", "v6 incorporates"),
    (s: string) => s.replaceAll("Artificial Analysis has evaluated Claude Opus 5.6 (Max, Default Fallback)", "Artificial Analysis has evaluated Claude Opus 5.6 (High)"),
    (s: string) => s.replaceAll("HLE-Diamond (75.9%)", "HLE-Diamond (75.9%), HLE-Diamond (73.9%)"),
    (s: string) => s.replaceAll("HLE-Diamond (75.9%)", "HLE-Diamond (75.9 points)"),
    (s: string) => s.replace("<li>HLE-Diamond (75.9%)", "<li>HLE-Diamond (73.9%)"),
  ]) {
    const { facts, holds } = run(metric, change);
    expect(facts.some(row => row.key === key)).toBeFalse();
    expect(holds.some(row => row.key === key)).toBeTrue();
  }
  const { holds } = run(metric, undefined, rows => { rows.en.find(row => row.id === "bench-12")!.valueInput = 73.9; });
  expect(holds).toEqual([{ key, reason: "Conflicting score bench-12" }]);
});

test("ARC separates the semi-private versions from the provider adapter", () => {
  expect(run("benchmarks.arc_agi_2").facts.find(f => f.key === "bench-29")?.value).toBe(95.4);
  expect(run("benchmarks.arc_agi_3").facts.find(f => f.key === "bench-32")?.value).toBe(86.6);
  const missing = run("benchmarks.arc_agi_3", html => html.replaceAll("v3_Semi_Private", "adapter"));
  expect(missing.facts).toHaveLength(0);
  expect(missing.holds).toHaveLength(3);
});

test("3:1 cost needs both the official tariff and the correct model configuration", () => {
  const { facts, holds } = run("models.blended_usd");
  expect(facts.find(f => f.key === "pareto-01")).toMatchObject({
    value: 8, sources: [
      "https://platform.claude.com/docs/en/about-claude/pricing",
      "https://artificialanalysis.ai/models/claude-opus-5-6",
    ],
  });
  expect(facts.find(f => f.key === "pareto-13")?.value).toBe(0.2625);
  expect(holds.some(h => h.key === "pareto-10" && h.reason === "NO_CAPTURE")).toBeTrue();
  const newRelease = run("models.blended_usd", html => html.replaceAll("DeepSeek-V4.1-Flash-1214", "DeepSeek-V4.1-Flash-1220"));
  expect(newRelease.holds.some(h => h.key === "pareto-13")).toBeTrue();
  const result = run("models.blended_usd", undefined, rows => {
    Object.assign(rows.en.find(row => row.id === "pareto-01")!, { blendedPrice: 4 });
    Object.assign(rows.fr.find(row => row.id === "pareto-02")!, { intelligenceConfig: "High" });
    Object.assign(rows.fr.find(row => row.id === "pareto-03")!, { valueOutput: 20 });
  });
  for (const key of ["pareto-01", "pareto-02", "pareto-03"]) {
    expect(result.holds.some(h => h.key === key)).toBeTrue();
    expect(result.facts.some(f => f.key === key)).toBeFalse();
  }
});

test("model cards convert trillions, preserve decimals and use the decoder count", () => {
  const total = run("models.total_parameters");
  const active = run("models.active_parameters");
  expect(total.facts.find(f => f.key === "ow-01")?.value).toBe(2800);
  expect(active.facts.find(f => f.key === "ow-08")?.value).toBe(5.1);
  expect(active.facts.find(f => f.key === "ow-05")?.value).toBe(16);
  expect(total.holds.some(h => h.key === "ow-11")).toBeTrue();
  const altered = run("models.total_parameters", html => html.replaceAll("2.8T", "2.8B"));
  expect(altered.holds.some(h => h.key === "ow-01")).toBeTrue();
});

test("an output speed discrepancy cannot overwrite or suppress a verified open-weight index", () => {
  const edit = (rows: Rows) => {
    for (const locale of ["fr", "en"] as const) {
      rows[locale].find(row => row.id === "ow-20")!.valueOutput = 37;
    }
  };
  const matched = run("models.open_index", undefined, edit);
  expect(matched.holds.some(h => h.key === "ow-20.speed")).toBeFalse();
  const changed = run("models.open_index", html => html.replaceAll("37 tok/s", "38 tok/s"), edit);
  expect(changed.facts.find(f => f.key === "ow-20")?.value).toBe(43);
  expect(changed.holds.some(h => h.key === "ow-20.speed")).toBeTrue();
});
