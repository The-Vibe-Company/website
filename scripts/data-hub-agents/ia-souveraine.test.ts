import { expect, test } from "bun:test";
import { evidence } from "./citation-rules/ia-souveraine";
import { scan } from "./connector";
import { connectors as studies } from "./studies";
import {
  pinnedSource, readFixture, replayRule, sourceNumber, sovereignConnectors, sovereignEditorial, verifyExtract,
} from "./ia-souveraine";

const ruleFor = (id: string) => evidence.find((rule) => rule.id === id)!;

test("every sovereign AI figure has pinned evidence and is checked in both editions", () => {
  const rows = sovereignEditorial();
  expect(evidence.map(({ id }) => id).sort()).toEqual(rows.fr.map(({ id }) => id));
  expect(evidence.map(({ id }) => id).sort()).toEqual(rows.en.map(({ id }) => id));
  const blocked: string[] = [];
  for (const rule of evidence) {
    if (replayRule(rule, rows).blocked) blocked.push(rule.id);
    if (rule.pdf) console.info(`[ok] ${rule.id}: regenerated PDF text with pdftotext and matched the pinned extract`);
  }
  expect(blocked).toEqual(["souv-26", "souv-27", "souv-28"]);
});

test("the published Commission sites connector separately replays 19 factories and 13 antennas", () => {
  const rule = ruleFor("souv-05");
  const { facts, holds } = scan(studies.find(({ metric }) => metric === "commission.ai_sites")!,
    sovereignEditorial(), { [rule.sourceUrl]: rule.archive });
  expect(holds).toEqual([]);
  for (const [prefix, expected] of [["factory.", 19], ["antenna.", 13]] as const) {
    const sites = facts.filter(({ key }) => key.startsWith(prefix));
    expect(sites.every(({ related }) => related?.includes(rule.id))).toBe(true);
    expect(sites.reduce((total, { value }) => total + Number(value), 0)).toBe(expected);
  }
});

test("page connectors replay full dates, Article 99 scales and actual catalogue counts", () => {
  const rows = sovereignEditorial();
  const pins = Object.fromEntries(evidence.map(({ sourceUrl, archive }) => [sourceUrl, archive]));
  const [timeline, penalties, catalogue] = sovereignConnectors;
  const dates = scan(timeline, rows, pins);
  expect(dates.facts.map(({ value }) => value)).toEqual(["2025-02-02", "2025-08-02", "2026-08", "2027-12-02"]);
  expect(dates.holds).toEqual([]);
  expect(scan(penalties, rows, pins).facts.map(({ value }) => value)).toEqual([35, 7, 15, 3, 7.5, 1]);
  const { facts, holds, proofs } = scan(catalogue, rows, pins);
  expect(holds.map(({ key }) => key)).toEqual(["souv-27"]);
  expect(proofs[ruleFor("souv-25").sourceUrl]).toEqual(ruleFor("souv-25").archive);
  expect(facts.map(({ value }) => value)).toEqual([32, 15]);
  expect(replayRule(ruleFor("souv-27"), rows).input).toBe(19);
  expect(replayRule(ruleFor("souv-15"), rows).input).toBe(27.2);
});

test("French decimal and grouped amounts, English grouped integers and exact scaling", () => {
  expect(["8,5", "7&nbsp;500&nbsp;000", "486\u202f839\u202f500", "5,427"].map(sourceNumber))
    .toEqual([8.5, 7500000, 486839500, 5427]);
  expect(() => sourceNumber("7 50 000")).toThrow("Unsupported source number");
  expect(replayRule(ruleFor("souv-28"), sovereignEditorial()).input).toBe(486.8395);
});

test("modified fixture or source tokens are rejected", () => {
  const rule = ruleFor("souv-24");
  const bytes = readFixture(rule);
  const source = pinnedSource(rule);
  expect(() => verifyExtract(rule, Buffer.concat([bytes, Buffer.from(" ")]), source)).toThrow("fixture checksum");
  expect(() => replayRule(rule, sovereignEditorial(), source.replace("7&nbsp;500&nbsp;000", "8&nbsp;500&nbsp;000")))
    .toThrow("extract absent from archive");
});

for (const locale of ["fr", "en"] as const) {
  test(locale + " rejects a wrong value, source URL, or timeline month", () => {
    const rows = sovereignEditorial();
    const penalty = rows[locale].find(({ id }) => id === "souv-24")!;
    penalty.valueOutput = 2;
    expect(() => replayRule(ruleFor(penalty.id), rows)).toThrow(locale + " editorial value mismatch");
    penalty.valueOutput = 1;
    penalty.url += "?changed";
    expect(() => replayRule(ruleFor(penalty.id), rows)).toThrow(locale + " editorial identity");
    const timeline = rows[locale].find(({ id }) => id === "souv-20")!;
    timeline.figure = locale === "fr" ? "Septembre 2026" : "September 2026";
    expect(() => replayRule(ruleFor(timeline.id), rows)).toThrow(locale + " editorial identity");
  });
}
