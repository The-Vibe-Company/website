import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fr from "../../content/data/prix-intelligence-ia/fr.json";
import en from "../../content/data/prix-intelligence-ia/en.json";
import { generatePrixIntelligenceEditions, writeOrCheckPrixIntelligenceEditions } from "./build-prix-intelligence-ia";

test("rebuilds the two editorial editions including both frontiers and the Grok catalogue rates", () => {
  const editions = generatePrixIntelligenceEditions();
  expect(editions).toEqual({ fr, en });
  for (const edition of Object.values(editions)) {
    const rows = edition.chapters.flatMap(chapter => chapter.stats);
    expect(rows.map(row => row.id).sort()).toEqual(
      Array.from({ length: 19 }, (_, i) => "pareto-" + String(i + 1).padStart(2, "0")),
    );
    expect(rows.find(row => row.id === "pareto-19")).toMatchObject({
      valueInput: 2, valueOutput: 6, blendedPrice: 3, intelligenceIndex: 60,
    });
  }
  expect(() => writeOrCheckPrixIntelligenceEditions(true)).not.toThrow();
});

test("check mode rejects a stale edition without writing either file", () => {
  const directory = mkdtempSync(join(tmpdir(), "prix-intelligence-ia-"));
  try {
    writeOrCheckPrixIntelligenceEditions(false, directory);
    const frFile = join(directory, "fr.json");
    const enFile = join(directory, "en.json");
    const original = readFileSync(frFile, "utf8");
    writeFileSync(enFile, "stale");
    expect(() => writeOrCheckPrixIntelligenceEditions(true, directory)).toThrow("en: price/intelligence edition is stale");
    expect(readFileSync(frFile, "utf8")).toBe(original);
    expect(readFileSync(enFile, "utf8")).toBe("stale");
    expect(readdirSync(directory).sort()).toEqual(["en.json", "fr.json"]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
