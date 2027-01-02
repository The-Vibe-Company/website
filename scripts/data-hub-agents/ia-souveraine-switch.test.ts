import { expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generateSovereignEditions, writeOrCheckSovereignEditions } from "./build-ia-souveraine";
import { evidence } from "./citation-rules/ia-souveraine";
import { readFixture, sovereignEditorial, verifyRow } from "./ia-souveraine";

test("committed sovereign AI editions match the offline replay", () => {
  expect(() => writeOrCheckSovereignEditions(true)).not.toThrow();
});

test("sovereign AI generation rejects missing, duplicate, or inconsistent evidence", () => {
  expect(() => generateSovereignEditions(evidence.slice(1))).toThrow("exactly one rule");
  expect(() => generateSovereignEditions([...evidence.slice(1), evidence[1]])).toThrow("exactly one rule");
  const inconsistent = { ...evidence[0], figures: ["incorrect", "incorrect"] as [string, string] };
  expect(() => generateSovereignEditions([inconsistent, ...evidence.slice(1)])).toThrow("displayed figure mismatch");
});

test("a displayed figure's third observation is checked even when both stored values agree", () => {
  const rule = evidence.find(({ id }) => id === "souv-13")!;
  const changed = {
    ...rule,
    parts: rule.parts.map(([pattern, expected]): [RegExp, string] =>
      expected === "Neuf" ? [new RegExp(pattern.source.replace("Neuf", "seven")), "seven"] : [pattern, expected],
    ),
  };
  const text = readFixture(rule).toString().replace("Neuf", "seven");
  expect(() => verifyRow(changed, text, sovereignEditorial())).toThrow("displayed figure mismatch");
});

test("sovereign AI check rejects stale output on disk", () => {
  const directory = mkdtempSync(join(tmpdir(), "sovereign-editions-"));
  try {
    writeOrCheckSovereignEditions(false, directory);
    writeFileSync(join(directory, "en.json"), "{}\n");
    expect(() => writeOrCheckSovereignEditions(true, directory)).toThrow("en: sovereign AI edition is stale");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
