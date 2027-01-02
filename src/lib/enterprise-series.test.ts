import { expect, test } from "bun:test";
import { GET } from "@/app/api/data-series/enterprise-ai/route";
import { api, comparisonYear, contrast, EU, gap, type Slice } from "./enterprise-series";
import { hash, readRevisions, readSeries } from "./enterprise-series-store";
import { absoluteUrl } from "./site";

const get = (query = "") => GET(new Request(absoluteUrl(api + "?" + query)));
const [first] = readRevisions();
const query = "geo=FR&year=2026&tech=ANY&edition=" + first;

test("a partial editorial refresh cannot combine different survey years", () => {
  expect(comparisonYear("2026", "2026", "2026")).toBe(2026);
  for (const years of [["2026","2027","2026"], ["2026","2026","2027"], ["2025","2026","2026"], [null,null,null]])
    expect(() => comparisonYear(...years)).toThrow("Inconsistent adoption comparison years");
});

test("the API describes the series without serializing the cube", async () => {
  const manifest = await get().json();
  const series = readSeries()!;
  expect(manifest).toMatchObject({ count: series.rows.size, edition: series.edition, benchmark: EU });
  expect(manifest.dimensions.geo).toContain("FR");
  expect(manifest.dimensions.year).toContain(2026);
  expect(manifest.rows).toBeUndefined();
  expect(hash(await get("receipt=" + first).text())).toBe(first);
});

test("the historical comparison is bounded, reproducible and links both ways", async () => {
  const res = get(query);
  expect(res.headers.get("cache-control")).toContain("immutable");
  expect(res.headers.get("x-robots-tag")).toContain("noindex");
  const raw = await res.text();
  expect(raw.length).toBeLessThan(50000);
  const data = JSON.parse(raw);
  const { rows }: Slice = data;
  expect(rows).toHaveLength(10);
  expect(rows.every((r) => r.batch === first && r.tech === "ANY" && r.year === 2026)).toBe(true);
  expect(gap(rows, "FR")).toBe(45.5);
  expect(gap(rows, EU)).toBe(42);
  expect(contrast(rows, "FR")).toBe(3.5);
  expect(contrast(rows.slice(5), "FR")).toBeNull();
  expect(data.gaps).toMatchObject({ territory: 45.5, union: 42, difference: 3.5 });
  for (const [i, slug] of ["/fr/data/adoption-ia-entreprise", "/en/data/enterprise-ai-adoption"].entries())
    expect(data.links[i]).toBe(absoluteUrl(slug) + "#enterprise-ai?" + query);
  for (const format of ["csv", "md"]) {
    const text = await get(query + "&format=" + format).text();
    expect(text.trim().split("\n")).toHaveLength(rows.length + (format === "csv" ? 1 : 2));
    expect(text).toContain(data.source);
    expect(text).toContain(data.links[1]);
    expect(text).toContain(data.license);
  }
});

test("no fallbacks to other editions, countries or suppressed observations", async () => {
  for (const params of ["edition=bad", "receipt=bad", "geo=ZZ&year=2026", "geo=FR&year=1999"])
    expect(get(params).status).toBe(404);
  for (const params of [
    "geo=FR",
    "geo=FR&year=26",
    query + "&format=xml",
    query + "&geo=DE",
    query + "&x=y",
    "geo=FR&year=2026&tech=constructor",
  ])
    expect(get(params).status).toBe(400);
  const data: Slice = await get("geo=FR&year=2025&edition=" + first).json();
  expect(data.rows.some((r) => r.geo === EU && r.size === "GE10")).toBe(false);
});
