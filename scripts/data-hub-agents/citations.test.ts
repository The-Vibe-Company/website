import { readFileSync } from "node:fs";
import type { Stat } from "../../src/lib/data-hub";
import { archive, editorial } from "./connector";
import { expect, test } from "bun:test";
import { rules } from "./citation-rules";
import { convertedHistoryRules } from "./citation-rules/converted-history";
import { figurePrices, replayCitationRules, verifyCitationRules, type CitationRule } from "./citations";

const [first, second] = rules;
const replay = (changes: Partial<CitationRule>) => verifyCitationRules([{ ...first, ...changes }]);

test("replay pinned source rows and extract numeric or literal values", () => {
  expect(verifyCitationRules()).toBe(229);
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
  const missing = new Set([56, 57, 58, 59, 60]);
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
      const expected = [
        ["pricing.input_usd", row.valueInput, row.url],
        ["pricing.output_usd", row.valueOutput, row.url],
      ];
      const actual = pair.map(rule => [rule.metric, rule.value, rule.publishedPriceUrl ?? rule.sourceUrl]);
      expect(actual.sort()).toEqual(expected.sort());
    }
  }
});

test("converted tariffs replay offline and retain their exact source amounts and units", () => {
  const replayed = replayCitationRules(convertedHistoryRules);
  expect(replayed.map(({ id, source_value, value }) => [id, source_value, value])).toEqual([
    ["prix-hist-01-input", "0.002", "2"], ["prix-hist-01-output", "0.002", "2"],
    ["prix-hist-02-input", "0.03", "30"], ["prix-hist-02-output", "0.06", "60"],
    ["prix-hist-03-input", "0.06", "60"], ["prix-hist-03-output", "0.12", "120"],
    ["prix-hist-04-input", "0.0015", "1.5"], ["prix-hist-04-output", "0.002", "2"],
    ["prix-hist-05-input", "0.01", "10"], ["prix-hist-05-output", "0.03", "30"],
    ["prix-hist-06-input", "0.001", "1"], ["prix-hist-06-output", "0.002", "2"],
    ["prix-hist-07-input", "0.0005", "0.5"], ["prix-hist-07-output", "0.0015", "1.5"],
    ["prix-hist-09-input", "15", "0.15"], ["prix-hist-09-output", "60", "0.6"],
  ]);
  for (const result of replayed) {
    const cents = result.id.startsWith("prix-hist-09");
    expect(result.source_unit).toBe(cents ? "US cents / 1M tokens" : "USD / 1K tokens");
    expect(result.conversion).toEqual({ factor: cents ? "0.01" : "1000", to_unit: "USD / 1M tokens" });
  }
});

test("historical alternate archives retain the bilingual published citation bindings", () => {
  const alternate = rules.filter(rule => ["prix-hist-08", "prix-hist-31", "prix-hist-44"].includes(rule.key)
    && rule.sourceUrl.startsWith("https://arquivo.pt/"));
  expect(alternate.map(rule => rule.id)).toEqual([
    "prix-hist-08-input", "prix-hist-08-output", "prix-hist-31-output", "prix-hist-44-output",
  ]);
  expect(verifyCitationRules(alternate)).toBe(4);
  for (const rule of alternate) {
    expect(() => verifyCitationRules([{ ...rule, publishedPriceUrl: rule.sourceUrl }]))
      .toThrow("published price mismatch");
  }
  expect(rules.some(rule => rule.figureIds.includes("prix-31"))).toBe(false);
});

test("converted replay rejects changed source amounts, units and context", () => {
  const rule = convertedHistoryRules.find(rule => rule.id === "prix-hist-02-output")!;
  const sourceConversion = rule.sourceConversion!;
  expect(() => replayCitationRules([{ ...rule, sourceConversion: {
    ...sourceConversion, source_value: "0.060",
  } }])).toThrow("extracted value mismatch");
  expect(() => replayCitationRules([{ ...rule, sourceConversion: {
    ...sourceConversion, source_unit: "US cents / 1M tokens",
  } }])).toThrow("invalid source unit");
  expect(() => replayCitationRules([{ ...rule, extractor: /\$(\d+\.\d+) per 1M completion tokens/ }]))
    .toThrow("extracted value mismatch");
  const otherContext = convertedHistoryRules.find(rule => rule.id === "prix-hist-03-input")!;
  expect(() => replayCitationRules([{
    ...rule, fixturePath: otherContext.fixturePath, sha256: otherContext.sha256,
    // The same $0.06 in the same archive is an input rate at 32K.
  }])).toThrow("extracted value mismatch");
});

test("DevDay extractors require the shared per-1,000-token unit", () => {
  for (const rule of convertedHistoryRules.filter(rule => /prix-hist-0[56]/.test(rule.id))) {
    const fixture = readFileSync(new URL("./citation-rules/" + rule.fixturePath, import.meta.url), "utf8");
    const changedUnit = fixture.replace("per 1,000 tokens", "per 1,000,000 tokens");
    expect(fixture.match(rule.extractor)?.[1]).toBe(rule.sourceConversion!.source_value);
    expect(changedUnit.match(rule.extractor)).toBeNull();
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
  for (const id of ["prix-hist-68", "prix-hist-69"]) {
    const pair = rules.filter(rule => rule.key === id && rule.metric.endsWith("_eur"));
    expect(pair.map(rule => rule.metric)).toEqual(["pricing.input_eur", "pricing.output_eur"]);
    const [input, output] = pair.map(rule => String(rule.value));
    const tax = id === "prix-hist-68" ? " HT" : "";
    for (const locale of ["fr", "en"]) {
      const data = JSON.parse(readFileSync(`content/data/prix-modeles-ia/${locale}.json`, "utf8"));
      const row = data.chapters.flatMap((chapter: { stats: Stat[] }) => chapter.stats)
        .find((stat: Stat) => stat.id === id);
      expect(pair.every(rule => rule.sourceUrl === row.url)).toBe(true);
      expect(row.note).toContain(locale === "fr"
        ? `${input.replace(".", ",")} €${tax} en entrée et ${output.replace(".", ",")} €${tax} en sortie`
        : `€${input} input and €${output} output`);
    }
  }
});


test("France captures check both published prices and retain the cited URL", () => {
  for (const id of ["prix-05", "prix-06", "prix-07", "prix-13", "prix-14"]) {
    const pair = rules.filter(rule => rule.figureIds.includes(id));
    expect(pair.map(rule => rule.metric)).toEqual(["pricing.input_usd", "pricing.output_usd"]);
    expect(verifyCitationRules(pair)).toBe(2);
    expect(() => verifyCitationRules([{ ...pair[0], publishedPriceUrl: pair[0].sourceUrl }]))
      .toThrow("published price mismatch");
    expect(() => verifyCitationRules([{ ...pair[0], metric: "pricing.output_usd" }]))
      .toThrow("published price mismatch");
  }
});

test("identical Gemini tables cannot be tied to the sibling editorial model", () => {
  const hydrogen = rules.find(rule => rule.id === "prix-14-input")!;
  expect(() => verifyCitationRules([{ ...hydrogen, figureIds: ["prix-13"] }]))
    .toThrow("published price mismatch");
});

test("secondary subscription prices replay against each published figure position", () => {
  const max = rules.find(rule => rule.id === "prix-39-max-annual")!;
  expect(verifyCitationRules([max])).toBe(1);
  expect(() => verifyCitationRules([{
    ...max, publishedFigure: { fr: { currency: "USD", position: 0 } },
  }])).toThrow("published figure mismatch");
  expect(() => verifyCitationRules([{
    ...max, publishedFigure: { en: { currency: "EUR", position: 1 } },
  }])).toThrow("published figure mismatch");
});

test("grouped subscription amounts cannot match a smaller price", () => {
  expect(figurePrices("103 €, 1\u202f229 € ou 510 € TTC par mois", "fr").map(p => p.value))
    .toEqual([103, 1229, 510]);
  expect(figurePrices("$100, $200,000, or $500 per month", "en").map(p => p.value))
    .toEqual([100, 200000, 500]);
});

test("replay coding agent percentages against both editorial languages", () => {
  const coding = rules.filter(rule => rule.dataset === "coding-agents" && rule.metric === "coding.percent");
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

test("GitHub star counts match each repository and both published rows exactly", () => {
  const stars = rules.filter(rule => rule.metric === "coding.github_stars");
  expect(verifyCitationRules(stars)).toBe(4);
  const rows = (locale: string): Stat[] => JSON.parse(readFileSync(
    "content/data/coding-agents/" + locale + ".json", "utf8",
  )).chapters.flatMap((chapter: { stats: Stat[] }) => chapter.stats);
  for (const rule of stars) {
    expect(() => verifyCitationRules([{ ...rule, value: Number(rule.value) + 1 }])).toThrow("value mismatch");
    for (const locale of ["fr", "en"] as const) {
      const row = rows(locale).find(item => item.id === rule.id)!;
      expect(row.url).toBe(rule.sourceUrl);
      expect(row.valueInput).toBe(Number(rule.value));
      expect(row.checkedAt).toBe(rule.archive.capturedAt.slice(0, 10));
      const number = Number(rule.value).toLocaleString("en-US").replaceAll(",", locale === "fr" ? " " : ",");
      expect(row.figure).toStartWith(number + " ");
      expect(row.citationText).toContain(row.figure);
      expect(row.citationMarkdown).toContain(row.figure);
    }
  }
});
