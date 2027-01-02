import { readFileSync } from "node:fs";
import type { Stat } from "../../src/lib/data-hub";
import { archive, editorial } from "./connector";
import { expect, test } from "bun:test";
import { rules } from "./citation-rules";
import { verifyCitationRules, type CitationRule } from "./citations";

const [first, second] = rules;
const replay = (changes: Partial<CitationRule>) => verifyCitationRules([{ ...first, ...changes }]);

test("replay pinned source rows and extract numeric or literal values", () => {
  expect(verifyCitationRules()).toBe(125);
  expect(replay({ value: "8.00" })).toBe(1);
});

test("check fixture integrity and exact passage before extraction", () => {
  expect(() => replay({ sha256: second.sha256 })).toThrow("checksum");
  expect(() => replay({ passage: first.passage + " " })).toThrow("missing passage");
  expect(() => replay({ value: 80 })).toThrow("value mismatch");
  expect(() => replay({ extractor: /(\d)/ })).toThrow("value mismatch");
});

test("never silently use the latest archive or an unrelated capture", () => {
  expect(() => replay({
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    archive: {
      capturedAt: "2027-01-01T12:47:36.275044Z",
      digest: "3190a0a402cd56cbe3f7e052485716d55fc58bb20adae1ca1afc747aa7c8f5dd",
    },
  })).toThrow("extract absent from archive");
  expect(() => replay({ archive: undefined })).toThrow("missing archive link");
  expect(() => replay({ sourceUrl: "https://missing.invalid/" })).toThrow("ENOENT");
  expect(() => replay({ archive: { ...first.archive, digest: second.sha256 } })).toThrow("INVALID_CAPTURE");
});

test("replay both published USD prices for every supported row in both locales", () => {
  const missing = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 31, 44, 56, 57, 58, 59, 60]);
  for (const rows of Object.values(editorial("prix-modeles-ia"))) {
    const scope = rows.filter(row => row.kind === "api-history" || row.id === "prix-42");
    expect(scope).toHaveLength(73);
    for (const row of scope) {
      const pair = rules.filter(rule => rule.figureIds.includes(row.id) && rule.metric.endsWith("_usd"));
      if (missing.has(Number(row.id.replace("prix-hist-", "")))) {
        expect(pair).toHaveLength(0);
        continue;
      }
      if (row.valueInput == null || row.valueOutput == null) throw Error(row.id + ": missing price");
      expect(pair.map(rule => [rule.metric, rule.value, rule.sourceUrl])).toEqual([
        ["pricing.input_usd", row.valueInput, row.url],
        ["pricing.output_usd", row.valueOutput, row.url],
      ]);
    }
  }
});

test("reject cached or old prices, fixture traversal and unpinned redirects", () => {
  const flash = rules.find(rule => rule.id === "prix-42-output")!;
  const large = rules.find(rule => rule.id === "prix-hist-38-input")!;
  expect(() => verifyCitationRules([{ ...flash, value: 0.025 }])).toThrow("value mismatch");
  expect(() => verifyCitationRules([{ ...large, value: 3 }])).toThrow("value mismatch");
  expect(() => replay({ fixturePath: "../gpt-6.3-astra.html" })).toThrow("invalid fixture path");
  expect(() => archive("https://x.ai/news/grok-4-6")).toThrow("UNEXPECTED_REDIRECT");
});

test("Mistral Large EUR prices match the input and output notes in both languages", () => {
  const pair = rules.filter(rule => rule.key === "prix-hist-69" && rule.metric.endsWith("_eur"));
  expect(pair.map(rule => rule.metric)).toEqual(["pricing.input_eur", "pricing.output_eur"]);
  const [input, output] = pair.map(rule => String(rule.value));
  for (const locale of ["fr", "en"]) {
    const data = JSON.parse(readFileSync(`content/data/prix-modeles-ia/${locale}.json`, "utf8"));
    const row = data.chapters.flatMap((chapter: { stats: Stat[] }) => chapter.stats)
      .find((stat: Stat) => stat.id === "prix-hist-69");
    expect(pair.every(rule => rule.sourceUrl === row.url)).toBe(true);
    expect(row.note).toContain(locale === "fr"
      ? `${input.replace(".", ",")} € en entrée et ${output.replace(".", ",")} € en sortie`
      : `€${input} input and €${output} output`);
  }
});

test("replay coding agent percentages against both editorial languages", () => {
  const coding = rules.filter(rule => rule.dataset === "coding-agents");
  expect(verifyCitationRules(coding)).toBe(7);
  for (const rows of Object.values(editorial("coding-agents"))) {
    for (let i = 29; i <= 35; i++) {
      const id = "coding-" + i;
      const row = rows.find(row => row.id === id);
      if (row?.valueInput == null) throw Error(id + ": missing percentage");
      const matches = coding.filter(rule => rule.figureIds.includes(id));
      expect(matches.map(rule => [rule.sourceUrl, rule.value])).toEqual([[row.url, row.valueInput]]);
    }
  }
});

test("reject the execution percentage for planning and nested fixture paths", () => {
  const planning = rules.find(rule => rule.id === "coding-35")!;
  expect(() => verifyCitationRules([{ ...planning, value: 80 }])).toThrow("value mismatch");
  expect(() => verifyCitationRules([{ ...planning, fixturePath: "coding-agents/../coding-35.txt" }]))
    .toThrow("invalid fixture path");
});
