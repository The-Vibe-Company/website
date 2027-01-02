import { expect, test } from "bun:test";
import rules from "./citation-rules/sorties-modeles-ia/rules.json";
import { replayReleaseRule, verifyReleaseReplay } from "./sorties-modeles-ia";

test("releases replay both locales, including both values in context and cadence rows", () => {
  const { fr, en } = verifyReleaseReplay();
  expect(fr).toEqual(en);
  expect(fr.observations).toHaveLength(53);
  expect(fr.derived).toEqual(["rel-27", "rel-28", "rel-29", "rel-30"]);
  expect(fr.citations).toHaveLength(16);
  expect(fr.blocked).toEqual([]);
  expect(fr.D).toEqual([]);
});

test("release rules reject a changed capture pin, fixture hash, replay, redirect and extraction", () => {
  const rule = rules.find(r => r.key === "rel-14")!;
  expect(replayReleaseRule(rule)).toEqual([20260921]);
  for (const change of [
    { capturedAt: "2000-01-01T00:00:00Z" },
    { sha256: "0".repeat(64) },
    { finalUrl: "https://example.org" },
    { archiveUrl: rule.archiveUrl.replace(/\d{14}/, "20000101000000") },
    { fields: ["(missing)"] },
  ]) expect(() => replayReleaseRule({ ...rule, ...change })).toThrow();
});
