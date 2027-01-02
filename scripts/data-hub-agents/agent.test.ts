import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { asCoordinate, sector, type Batch, type Observation } from "../../src/lib/enterprise-series";
import { batchBytes, hash, readRevisions, readSeries } from "../../src/lib/enterprise-series-store";
import { missingCells, propose, publish, verify } from "./agent";
import contract from "./contract.json";
import { compareTables, editorialChecks, evidence } from "./eurostat";
import { Journal } from "./journal";

// Keep the proof tied to an immutable edition even when newer captures arrive.
const initial: Batch = JSON.parse(batchBytes(readRevisions()[0]));
const input = evidence(initial.source, initial.control);
const checks = editorialChecks();
const request = contract.examples[0];
const key = [request.geo, request.year, "ANY", request.size].join(".");
const [value, flag] = input.cells.get(key)!;
const line = (fields: Record<string, unknown> = {}) => JSON.stringify({ ...request, ...fields });

test("the documented request selects a coordinate, only the proof supplies its value", () => {
  const invalid = [
    "{", "null", line({ value }), line({ source: input.proof.source }), line({ v: 2 }),
    line({ metric: "other" }), line({ expected: undefined }), line({ expected: "bad" }),
    line({ geo: "es" }), line({ year: "2026" }), line({ year: 999 }), line({ year: 10000 }),
    line({ size: "all" }), line({ tech: null }), line({ tech: "unknown" }),
  ];
  const { decisions, changes } = propose([...invalid, line(), line({ tech: "ANY" })], input, new Map(), checks);
  expect(decisions.slice(0, invalid.length)).toEqual(
    invalid.map((_, i) => ({ number: i + 1, status: "REJECT_SCHEMA" })),
  );
  expect(decisions.slice(-2)).toEqual([
    { number: invalid.length + 1, key, revision: null, status: "ADD", value },
    { number: invalid.length + 2, key, revision: null, status: "DUPLICATE" },
  ]);
  expect([...changes]).toEqual([[key, [value, flag]]]);
});

test("missing cells, quality holds and editorial conflicts cannot enter a batch", () => {
  const held = [...input.holds.keys()][0];
  const lines = [
    line({ year: 1000 }), line(asCoordinate(held)),
    ...Array.from(checks.held.keys(), id => line(asCoordinate(id))), line(),
  ];
  const conflict = { ...checks, values: new Map([[key, value + 1]]) };
  const { decisions, changes } = propose(lines, input, new Map(), conflict);
  expect(decisions.map(d => d.status)).toEqual([
    "MISSING", input.holds.get(held)!, ...checks.held.values(), "EDITORIAL_MISMATCH",
  ]);
  expect(changes.size).toBe(0);
});

test("editorial notes and secondary measurements cannot drift during a revision", () => {
  // Keep the test valid when an editorial bot changes the reference year.
  for (const [geo,tech,size] of [
    ["FR","ANY","50-249"], ["EU27_2020","ANY","10-49"], ["EU27_2020","ANY","50-249"],
    ["EU27_2020","PVSG","GE10"], ["EU27_2020","NLG","GE10"], ["EU27_2020","ASR","GE10"],
  ]) {
    const ids = [...checks.values.keys()].filter(k => k.startsWith(geo+".") && k.endsWith("."+tech+"."+size));
    expect(ids).toHaveLength(1);
    const [id] = ids;
    const revised = {...input, cells:new Map(input.cells)};
    revised.cells.set(id,[checks.values.get(id)!+1,""]);
    const { decisions,changes } = propose([line(asCoordinate(id))],revised,new Map(),checks);
    expect(decisions[0].status).toBe("EDITORIAL_MISMATCH");
    expect(changes.size).toBe(0);
  }
});

test("updates require both the cell revision and a newer source edition, including flag changes", () => {
  const batch = "a".repeat(64);
  const before: Observation = {
    ...asCoordinate(key), batch, value: value + 1, flag,
    checkedAt: input.proof.capturedAt, updated: "2000-01-01T00:00:00Z",
  };
  const attempt = (old: Observation, expected: string | null) =>
    propose([line({ expected })], input, new Map([[key, old]]), checks);
  for (const [old, expected, status] of [
    [before, null, "REBASE"],
    [before, "b".repeat(64), "REBASE"],
    [{ ...before, updated: input.proof.updated }, batch, "HOLD_REVISION"],
    [{ ...before, updated: "3000-01-01T00:00:00Z" }, batch, "HOLD_REVISION"],
    [{ ...before, value }, null, "UNCHANGED"],
  ] as const) {
    const result = attempt(old, expected);
    expect(result.decisions[0]).toMatchObject({ status, revision: batch });
    expect(result.changes.size).toBe(0);
  }
  for (const old of [before, { ...before, value, flag: flag === "b" ? "" : "b" } as const]) {
    const result = attempt(old, batch);
    expect(result.decisions[0]).toMatchObject({ status: "UPDATE", revision: batch, value });
    expect(result.changes.get(key)).toEqual([value, flag]);
  }
});

function table(lang: "EN" | "FR"): Parameters<typeof compareTables>[0] {
  const axes = {
    freq: ["A"], sizeclas: ["GE10"], nace_r2_1: [sector], ai_tech: ["ANY"], unit: ["PC_ENT"],
    geo: lang === "EN" ? ["ES", "FR"] : ["FR", "ES"], time: ["2026"],
  };
  return {
    source: "ESTAT", updated: "2026-12-01T10:00:00Z",
    extension: { id: "ISOC_E_AITS", lang, annotation: [] },
    id: Object.keys(axes), size: Object.values(axes).map(axis => axis.length),
    dimension: Object.fromEntries(Object.entries(axes).map(([id, axis]) =>
      [id, { category: { index: Object.fromEntries(axis.map((code, i) => [code, i])) } }])),
    value: lang === "EN" ? { 0: 0, 1: 50 } : { 0: 50, 1: 0 },
    status: lang === "EN" ? { 0: "b" } : { 1: "b" },
  };
}

test("proofs align by category codes, preserve zero and require identical values and break flags", () => {
  const a = table("EN"), b = table("FR");
  const es = "ES.2026.ANY.GE10";
  expect(compareTables(a, b).cells.get(es)).toEqual([0, "b"]);
  for (const control of [{ ...b, status: {} }, { ...b, value: { 0: 50, 1: 1 } }]) {
    const { cells, holds } = compareTables(a, control);
    expect(cells.has(es)).toBe(false);
    expect(holds.get(es)).toBe("SOURCE_MISMATCH");
    expect(cells.get("FR.2026.ANY.GE10")).toEqual([50, ""]);
  }
  for (const primary of [{ ...a, status: { 0: "p" } }, { ...a, value: { 1: 50 } }]) {
    expect(compareTables(primary, b).holds.get(es)).toBe("QUALITY_OR_MISSING");
  }
  expect(() => compareTables(a, { ...b, updated: "2026-12-02T10:00:00Z" })).toThrow("Different Eurostat editions");
  expect(() => compareTables(a, a)).toThrow("Unexpected Eurostat dataset");
  expect(() => evidence(initial.source, "0".repeat(64))).toThrow("Missing or invalid primary source capture");
});

test("the published series replays from both archived responses to the same observations the site serves", () => {
  const { rows, versions } = verify();
  const served = readSeries();
  expect(versions.at(-1)).toBe(served?.edition);
  expect(rows.size).toBeGreaterThan(0);
  expect(rows).toEqual(served!.rows);
  for (const id of checks.held.keys()) expect(rows.has(id)).toBe(false);
});

test("disappearing observations are reported once, without changing history", () => {
  const prior = new Map(readSeries(readRevisions()[0])!.rows);
  const sparse = {...input, cells:new Map(input.cells), holds:new Map(input.holds)};
  sparse.cells.delete(key);
  expect(missingCells(sparse,prior)).toEqual([key]);
  sparse.holds.set(key,"QUALITY_OR_MISSING");
  expect(missingCells(sparse,prior)).toEqual([]);
  expect(prior.get(key)?.value).toBe(value);
});

describe("isolated publication", () => {
  let dir: string;
  let db: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "hub-publication-"));
    manifest([]);
    db = join(dir, "journal.sqlite");
  });
  function manifest(versions: string[]) {
    writeFileSync(join(dir, "index.json"), JSON.stringify(versions) + "\n");
  }
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  test("a stale writer cannot append, a retry after an interrupted rename reuses the exact receipt", () => {
    const first = propose([line()], input, new Map(), checks).changes;
    const second = propose([line({ size: "GE250" })], input, new Map(), checks).changes;
    const scratch = join(dir,".publish.tmp");
    writeFileSync(scratch,'{"v":1,');
    const ref = publish(dir, db, [], input, first);
    expect(readdirSync(dir)).not.toContain(".publish.tmp");
    const raw = batchBytes(ref, dir);
    expect(() => publish(dir, db, [], input, second)).toThrow("Manifest advanced");
    expect(readRevisions(dir)).toEqual([ref]);
    expect(readdirSync(dir).filter(name => name.endsWith(".json")).sort()).toEqual([ref + ".json", "index.json"]);
    manifest([]); // The file and receipt survived, the manifest did not.
    writeFileSync(scratch,'["unfinished');
    expect(publish(dir, db, [], input, first)).toBe(ref);
    expect(readdirSync(dir)).not.toContain(".publish.tmp");
    const journal = new Journal(db, false);
    try {
      expect(journal.list()).toHaveLength(1);
      expect(journal.history(ref)).toHaveLength(1);
      expect(journal.get(ref)).toMatchObject({ payload: raw, expectedSha256: ref, state: "proposed" });
    } finally { journal.close(); }
    const next = publish(dir, db, [ref], input, second);
    const { rows, versions } = verify(dir);
    expect(versions).toEqual([ref, next]);
    expect(rows.size).toBe(2);
    expect(rows.get(key)?.batch).toBe(ref);
    expect(rows.get([...second.keys()][0])?.batch).toBe(next);
    expect(propose([line()], input, rows, checks).changes.size).toBe(0);
  });

  test("replay rejects changed bytes, rehashed fabrications, repeated cells and a broken chain", () => {
    const changes = propose([line()], input, new Map(), checks).changes;
    const ref = publish(dir, db, [], input, changes);
    const raw = batchBytes(ref, dir);
    const original: Batch = JSON.parse(raw);
    function store(batch: Batch) {
      const body = JSON.stringify(batch) + "\n";
      const id = hash(body);
      writeFileSync(join(dir, id + ".json"), body);
      return id;
    }
    manifest([ref, ref]);
    expect(() => verify(dir)).toThrow("Invalid series manifest");
    manifest([store({ ...original, parent: ref })]);
    expect(() => verify(dir)).toThrow("Noncanonical batch");
    manifest([ref, store({ ...original, parent: ref })]);
    expect(() => verify(dir)).toThrow("Replayed or stale change");
    manifest([store({ ...original, cells: { [key]: [value + 1, flag] } })]);
    expect(() => verify(dir)).toThrow("No matching primary evidence");
    manifest([ref]);
    writeFileSync(join(dir, ref + ".json"), raw + " ");
    expect(() => verify(dir)).toThrow("checksum mismatch");
    manifest([]);
    expect(() => publish(dir, db, [], input, changes)).toThrow("Refusing to overwrite");
    expect(readRevisions(dir)).toEqual([]);
  });
});
