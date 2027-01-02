import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { publicDataFor } from "../../src/lib/data-hub";
import { metric, seriesId } from "../../src/lib/enterprise-series";
import { readSeries } from "../../src/lib/enterprise-series-store";
import { buildCatalogue, queryCatalogue } from "./catalogue";

const dir = mkdtempSync(join(tmpdir(), "hub-index-"));
const db = join(dir, "catalogue.sqlite");
const hubs = { fr: publicDataFor("fr"), en: publicDataFor("en") };
const series = readSeries();
const pages = hubs.fr.datasets;
const count = pages.reduce((n, d) => n + d.statsCount, 0);

beforeAll(() => {
  expect(buildCatalogue(db)).toEqual({
    editorial: count * 2, observations: series?.rows.size ?? 0, edition: series?.edition ?? null,
  });
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

test("the public ID resolves to both languages and each link reaches the row", () => {
  const { id } = pages[0].chapters[0].stats[0];
  const { rows } = queryCatalogue(db, { id });
  expect(rows).toHaveLength(2);
  for (const locale of ["fr", "en"] as const) {
    const { rows: localized, total } = queryCatalogue(db, { id, locale });
    expect(total).toBe(1);
    expect(localized[0]).toMatchObject({ id, locale, path: hubs[locale].datasets[0].slug + "#" + id });
  }
  expect(queryCatalogue(db, { locale: "fr" }).total).toBe(count);
  expect(queryCatalogue(db, { locale: "en" }).total).toBe(count);
});

test("a series observation returns its own revision as a request, without duplicating translations", () => {
  const { total, rows } = queryCatalogue(db, { dataset: seriesId });
  expect(total).toBe(series?.rows.size ?? 0);
  if (!series) return;
  for (const hit of rows) {
    const { geo, year, size, tech, batch, value, flag } = series.rows.get(hit.id)!;
    expect(hit).toMatchObject({
      locale: null, value, flag, request: { v: 1, metric, geo, year, size, tech, expected: batch },
    });
    expect(queryCatalogue(db, { geo, year: String(year), size, tech }).rows).toEqual([hit]);
  }
});

test("pagination is stable and all search terms are literal and accent-insensitive", () => {
  const first = queryCatalogue(db);
  expect(first.nextPage).toBe(2);
  expect(first.rows).toHaveLength(25);
  const next = queryCatalogue(db, { page: 2 });
  const ids = [...first.rows, ...next.rows].map(hit => hit.id + "/" + hit.locale);
  expect(new Set(ids).size).toBe(50);
  expect(queryCatalogue(db, { page: 2 })).toEqual(next);
  expect(queryCatalogue(db, { page: first.total + 1 })).toMatchObject({ nextPage: null, rows: [] });
  expect(() => queryCatalogue(db, { page: 0 })).toThrow("Invalid page");
  const matches = queryCatalogue(db, { q: "Eurostat salariés", locale: "fr" });
  expect(matches.total).toBeGreaterThan(0);
  expect(queryCatalogue(db, { q: "SALARIES eurostat", locale: "fr" })).toEqual(matches);
  expect(queryCatalogue(db, { q: "%%%" }).total).toBe(0);
});

test("duplicate IDs, invalid calendar dates, unknown sources and drift stop a rebuild", () => {
  const broken = structuredClone(hubs);
  const [a, b] = broken.en.datasets[0].chapters[0].stats;
  for (const change of [
    { id: b.id }, { id: "orphan" }, { checkedAt: "2026-02-31" },
    { url: "https://missing.example/" }, { valueInput: (a.valueInput ?? 0) + 1 },
  ]) {
    const original = { ...a };
    Object.assign(a, change);
    expect(() => buildCatalogue(db, broken, null)).toThrow();
    Object.assign(a, original);
  }
  expect(queryCatalogue(db).total).toBe(count * 2 + (series?.rows.size ?? 0));
});

test("a missing series is valid and a failed replacement preserves the previous snapshot", () => {
  const path = join(dir, "editorial.sqlite");
  expect(buildCatalogue(path, hubs, null).observations).toBe(0);
  if (series) {
    const invalid = structuredClone(series);
    invalid.rows.set("bad", series.rows.values().next().value!);
    expect(() => buildCatalogue(path, hubs, invalid)).toThrow("Invalid observation");
  }
  expect(queryCatalogue(path).total).toBe(count * 2);
  expect(() => buildCatalogue("catalogue.sqlite", hubs, null)).toThrow("outside the checkout");
});
