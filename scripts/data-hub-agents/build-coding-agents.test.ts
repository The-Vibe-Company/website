import { expect, test } from "bun:test";
import fr from "../../content/data/coding-agents/fr.json";
import en from "../../content/data/coding-agents/en.json";
import generatedFr from "../../src/generated/coding-agents/fr.json";
import generatedEn from "../../src/generated/coding-agents/en.json";
import { generateCodingEditions } from "./build-coding-agents";

test("offline coding-agents replay and both shipped editions match the rollback editions", () => {
  const replay = generateCodingEditions();
  expect(replay).toEqual({ fr, en });
  expect({ fr: generatedFr, en: generatedEn }).toEqual(replay);
});
