import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import {
  EU,
  asCoordinate,
  cellKey,
  sizes,
  type Batch,
  type Selection,
  type Slice,
  type Observation,
} from "./enterprise-series";

export const seriesDir = join(process.cwd(), "content/data-series/enterprise-ai");
export const hash = (bytes: string | Buffer) => createHash("sha256").update(bytes).digest("hex");
export const revisionPattern = /^[0-9a-f]{64}$/;
export function readRevisions(dir = seriesDir): string[] {
  const versions = JSON.parse(readFileSync(join(dir, "index.json"), "utf8"));
  if (
    !Array.isArray(versions) ||
    !versions.every((s) => typeof s === "string" && revisionPattern.test(s)) ||
    new Set(versions).size !== versions.length
  )
    throw Error("Invalid series manifest");
  return versions;
}
export function batchBytes(ref: string, dir = seriesDir) {
  if (!revisionPattern.test(ref)) throw Error("Invalid revision");
  const body = readFileSync(join(dir, ref + ".json"), "utf8");
  if (hash(body) !== ref) throw Error("Data release checksum mismatch");
  return body;
}

export function applyBatch(rows: Map<string, Observation>, batch: Batch, ref: string) {
  for (const [key, [value, flag]] of Object.entries(batch.cells)) {
    rows.set(key, {
      ...asCoordinate(key),
      value,
      flag,
      batch: ref,
      checkedAt: batch.capturedAt,
      updated: batch.updated,
    });
  }
}

/** Cache the current collection only. Historical links replay immutable additions to their edition. */
let latest:
  | { edition: string; rows: Map<string, Observation>; geos: Set<string>; years: number[] }
  | undefined;
export function readSeries(edition?: string) {
  const versions = readRevisions();
  const head = versions.at(-1);
  const target = edition ?? head;
  if (!target || !versions.includes(target)) return null;
  if (latest?.edition === target) return latest;
  const rows = new Map<string, Observation>();
  for (const ref of versions) {
    applyBatch(rows, JSON.parse(batchBytes(ref)), ref);
    if (ref === target) break;
  }
  const geos = new Set<string>();
  const years = new Set<number>();
  for (const row of rows.values()) {
    geos.add(row.geo);
    years.add(row.year);
  }
  const found = { edition: target, rows, geos, years: [...years].sort((a, b) => b - a) };
  if (target === head) latest = found;
  return found;
}

export function sliceOf(series: NonNullable<ReturnType<typeof readSeries>>, selection: Selection): Slice {
  const rows = [selection.geo, EU].flatMap((geo) =>
    sizes.flatMap((size) => series.rows.get(cellKey({ ...selection, geo, size })) ?? []),
  );
  return { ...selection, edition: series.edition, rows };
}
