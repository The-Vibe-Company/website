import { expect, test } from "bun:test";
import { rules } from "./citation-rules";
import { verifyCitationRules, type CitationRule } from "./citations";

const [first, second] = rules;
const replay = (changes: Partial<CitationRule>) => verifyCitationRules([{ ...first, ...changes }]);

test("replay pinned source rows and extract numeric or literal values", () => {
  expect(verifyCitationRules()).toBe(2);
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
