import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { publicDataFor } from "../../src/lib/data-hub";
import { metric, seriesId } from "../../src/lib/enterprise-series";
import { readSeries } from "../../src/lib/enterprise-series-store";
import { readObservations } from "../../src/lib/observation-store";
import { fragment } from "../../src/lib/observations";
import { buildCatalogue, queryCatalogue } from "./catalogue";

const dir = mkdtempSync(join(tmpdir(), "hub-index-"));
const db = join(dir, "catalogue.sqlite");
const hubs = { fr: publicDataFor("fr"), en: publicDataFor("en") };
const series = readSeries();
const collection = readObservations()!;
const observations = [...collection.groups.values()].reduce((n, group) => n + group.rows.size, 0);
const pages = hubs.fr.datasets;
const count = pages.reduce((n, d) => n + d.statsCount, 0);

beforeAll(() => {
  expect(buildCatalogue(db)).toEqual({
    editorial: count * 2, observations: series?.rows.size ?? 0, edition: series?.edition ?? null,
    v2: { observations, edition: collection.edition },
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

test("all datasets expose neutral v2 requests, localized citations and precise evidence", () => {
  const { groups, edition } = collection;
  expect(new Set([...groups.values()].map(g => g.dataset))).toEqual(new Set(hubs.fr.hub.pages.map(p => p.id)));
  for (const [metric, { dataset, rows }] of groups) {
    const row = rows.values().next().value!;
    const { key, batch, value, name } = row;
    expect(queryCatalogue(db, { metric }).total).toBe(rows.size);
    const result = queryCatalogue(db, { dataset, metric, key });
    const anchor = fragment({ dataset, metric, edition, key });
    expect(result.total).toBe(1);
    expect(result.rows[0]).toMatchObject({
      id: metric + ":" + key, locale: null, value, name,
      request: { v: 2, dataset, metric, key, expected: batch },
      paths: {
        fr: hubs.fr.hub.pages.find(p => p.id === dataset)!.url + anchor,
        en: hubs.en.hub.pages.find(p => p.id === dataset)!.url + anchor,
      },
      sources: row.sources.map(url => ({ url, ...row.evidence[url] })),
    });
  }
});

test("exact keys cannot shadow editorial IDs or collide across metrics", () => {
  const inputs = collection.groups.get("pricing.input_usd")!.rows;
  const outputs = collection.groups.get("pricing.output_usd")!.rows;
  const key = [...inputs.keys()].find(id => outputs.has(id))!;
  const matches = queryCatalogue(db, {dataset: "prix-modeles-ia", key});
  expect(matches.rows.map(r => r.id)).toContain("pricing.input_usd:" + key);
  expect(matches.rows.map(r => r.id)).toContain("pricing.output_usd:" + key);
  expect(queryCatalogue(db, {id: "rel-01"}).total).toBe(2);
  expect(queryCatalogue(db, {key: "rel-01", metric: "releases.announcement"}).total).toBe(1);
  const filters = { metric: "insee.ai_adoption", year: "2025" };
  const fr = queryCatalogue(db, {...filters, q: "manufacturiere"});
  expect(fr.total).toBe(1);
  expect(queryCatalogue(db, {...filters, q: "MANUFACTURING"})).toEqual(fr);
});

test("v2 lookup pins the current view and each row's own revision, rejecting incomplete evidence atomically", () => {
  const path = join(dir, "observations.sqlite");
  const snapshot = structuredClone(collection);
  snapshot.edition = "1".repeat(64);
  const group = snapshot.groups.values().next().value!;
  const row = group.rows.values().next().value!;
  const filters = { metric: group.metric, key: row.key };
  buildCatalogue(path, hubs, null, snapshot);
  const result = queryCatalogue(path, filters);
  expect(result.rows[0]).toMatchObject({request: {expected: row.batch}});
  const first = result.rows[0];
  if (!("paths" in first)) throw Error("missing observation paths");
  expect(first.paths.fr).toContain(snapshot.edition);
  delete row.evidence[row.sources[0]];
  expect(() => buildCatalogue(path, hubs, null, snapshot)).toThrow("Invalid observation evidence");
  expect(queryCatalogue(path, filters)).toEqual(result);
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
  expect(queryCatalogue(db).total).toBe(count * 2 + (series?.rows.size ?? 0) + observations);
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

test("the local catalogue keeps both translations and monetary units searchable", () => {
  const path = join(dir, "localized.sqlite");
  const snapshot = structuredClone(collection);
  const [text, money] = snapshot.groups.values();
  text.valueType = "text";
  money.valueType = "localized_money";
  for (const row of text.rows.values()) row.value = ["Propriétaire", "Proprietary"];
  for (const row of money.rows.values()) row.value = {
    fr: { value: 24, currency: "EUR", tax: "ttc" }, en: { value: 20, currency: "USD" },
  };
  buildCatalogue(path, hubs, null, snapshot);
  for (const [group, q] of [[text, "proprietary"], [money, "ttc"]] as const) {
    const row = group.rows.values().next().value!;
    expect(queryCatalogue(path, { metric: group.metric, key: row.key, q }).rows[0]).toMatchObject({ value: row.value });
  }
});
