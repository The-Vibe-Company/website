import { expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generateCostEditions, writeOrCheckCostEditions } from "./build-cout-projet-ia";
import { coutRules } from "./citation-rules/cout-projet-ia";

test("committed cost editions reproduce the offline replay", () => {
  writeOrCheckCostEditions(true);
});

test("cost edition generation rejects missing and altered evidence", () => {
  expect(() => generateCostEditions(coutRules.slice(1))).toThrow("incomplete figure evidence for cout-01");
  const rule = coutRules[0];
  expect(() => generateCostEditions([{ ...rule, value: 999 }, ...coutRules.slice(1)]))
    .toThrow("extracted value mismatch");
});

test("cost edition check rejects stale output on disk", () => {
  const directory = mkdtempSync(join(tmpdir(), "cost-editions-"));
  try {
    writeOrCheckCostEditions(false, directory);
    writeFileSync(join(directory, "en.json"), "{}\n");
    expect(() => writeOrCheckCostEditions(true, directory)).toThrow("en: cost edition is stale");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("both site editions load the generated files", () => {
  // An isolated import cache keeps the in-memory mutation out of other tests.
  const script = `
    import assert from "node:assert/strict";
    import fr from "./src/generated/cout-projet-ia/fr.json";
    import en from "./src/generated/cout-projet-ia/en.json";
    for (const edition of [fr, en]) edition.chapters[0].stats[0].figure = "Generated marker";
    const { DATASETS } = await import("./src/lib/data-hub");
    for (const locale of ["fr", "en"])
      assert.equal(DATASETS["cout-projet-ia"][locale].chapters[0].stats[0].figure, "Generated marker");
  `;
  const result = Bun.spawnSync([
    process.execPath, "--preload", "./scripts/data-hub-agents/no-network.preload.ts", "-e", script,
  ]);
  expect(result.stderr.toString()).toBe("");
  expect(result.exitCode).toBe(0);
});
