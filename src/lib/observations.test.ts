import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { FactValue, Measure, Publication } from "./observations";
import { GET as dataFile } from "@/app/api/data/[locale]/[file]/route";
import { GET as catalogue } from "@/app/api/data/[locale]/route";
import { GET } from "@/app/api/data-series/observations/route";
import { dataFor, downloadUrl, extensions, fileName, formats } from "./data-hub";
import { band, body, decoded, locales, render } from "./data-test-kit";
import { license } from "./enterprise-series";
import { batchBytes, hash, readRevisions, revisionPattern } from "./enterprise-series-store";
import { addPublication, observationsDir, readObservations, selectView } from "./observation-store";
import { endpoint, fragment, isMoney, observationUrl, type Language, type Option, type View } from "./observations";
import { absoluteUrl, DATA_HUBS } from "./site";

type Manifest = { edition: string; measures: (Option & { url: string })[] };
type Result = Omit<View, "rows"> & {
  link: string;
  next: string | null;
  rows: (View["rows"][number] & { link: string })[];
};
const get = (path: string) => GET(new Request(absoluteUrl(path)));
const versions = readRevisions(observationsDir);
const edition = versions.at(-1)!;
const pageUrl = (locale: Language, dataset: string) =>
  absoluteUrl(DATA_HUBS[locale].pages.find(page => page.id === dataset)!.url);
const manifest = (locale: Language): Promise<Manifest> => get(endpoint + "?locale=" + locale).json();

async function readPage(path: string): Promise<Result> {
  const response = get(path);
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("immutable");
  expect(response.headers.get("x-robots-tag")).toContain("noindex");
  expect(response.headers.get("access-control-allow-origin")).toBe("*");
  expect(response.headers.get("content-type")).toContain(formats.json);
  const text = await response.text();
  expect(text.length).toBeLessThan(50_000);
  const page = JSON.parse(text);
  expect(page.rows.length).toBeLessThanOrEqual(8);
  expect(page.license).toBe(license);
  return page;
}

async function checkExports(locale: Language, result: Result) {
  for (const format of ["csv", "md"] as const) {
    const response = get(observationUrl(locale, result, format));
    expect(response.headers.get("content-type")).toContain(formats[format]);
    const next = observationUrl(locale, { ...result, page: result.page + 1 }, format);
    expect(response.headers.get("access-control-expose-headers")).toBe("Link");
    expect(response.headers.get("link")).toBe(result.next ? '<' + absoluteUrl(next) + '>; rel="next"' : null);
    const lines = (await response.text()).trimEnd().split("\n").slice(format === "csv" ? 1 : 2);
    expect(lines).toHaveLength(result.rows.length);
    for (const [i, row] of result.rows.entries()) {
      for (const value of [row.link, row.batch, row.key, license, String(row.value)]) expect(lines[i]).toContain(value);
      for (const source of row.sources)
        for (const value of [source.url, source.digest, source.capturedAt, ...(source.replay ? [source.replay] : [])]) expect(lines[i]).toContain(value);
    }
  }
}

for (const locale of locales) {
  test(locale + " exposes bounded, attributable pages for every published measure", async () => {
    const index = await manifest(locale);
    expect(index).toMatchObject({ locale, license, edition });
    expect(index).not.toHaveProperty("rows");
    expect(new Set(index.measures.map(m => m.dataset)).size).toBe(9);
    for (const { dataset, metric, url, label, count } of index.measures) {
      expect(count).toBeGreaterThan(0);
      const base = { dataset, metric, edition };
      expect(url).toBe(observationUrl(locale, base));
      const first = await readPage(url);
      expect(first).toMatchObject({ ...base, locale, label, total: count, page: 1 });
      expect(first.link).toBe(pageUrl(locale, dataset) + fragment(base));
      expect(first.pages).toBe(Math.ceil(count / first.rows.length));
      // Exercise the first transition and terminal boundary even for very large series.
      const seen = new Set<string>();
      for (const page of new Set([1, Math.min(first.pages, 2), first.pages])) {
        const view = page === 1 ? first : await readPage(observationUrl(locale, { ...base, page }));
        expect(view.page).toBe(page);
        expect(view.next).toBe(page < first.pages ? observationUrl(locale, { ...base, page: page + 1 }) : null);
        expect(view.rows).toHaveLength(Math.min(first.rows.length, count - (page - 1) * first.rows.length));
        for (const row of view.rows) {
          expect(seen.has(row.key)).toBeFalse();
          seen.add(row.key);
          expect(row.link).toBe(pageUrl(locale, dataset) + fragment({ ...base, key: row.key }));
          expect(row.sources.length).toBeGreaterThan(0);
          expect(row.sources.every(s => s.url.startsWith("https://") && revisionPattern.test(s.digest))).toBeTrue();
        }
      }
      expect(get(observationUrl(locale, { ...base, page: first.pages + 1 })).status).toBe(404);
      await checkExports(locale, first);
      const q = first.rows[0].key.toUpperCase();
      const filtered = await readPage(observationUrl(locale, { ...base, q }));
      expect(filtered.rows[0].link).toBe(first.rows[0].link);
      expect(filtered.link).toBe(pageUrl(locale, dataset) + fragment({ ...base, q }));
    }
  });

  test(locale + " serves the first series and its evidence in every dataset and hub HTML", async () => {
    const { measures } = await manifest(locale);
    const { hub } = dataFor(locale);
    for (const { id, url } of [...hub.pages, { id: "", url: hub.slug }]) {
      const first = measures.find(m => !id || m.dataset === id)!;
      const view = await readPage(first.url);
      const html = render(body(url, locale), locale);
      expect(html.match(/<section id="observations"/g)).toHaveLength(1);
      const panel = decoded(band(html, "observations").split("</section>")[0]);
      expect(panel).toContain('role="search"');
      expect(panel).toContain(view.label);
      expect(panel).toContain(view.description);
      expect(panel).toContain(locale === "fr" ? "Copier la citation" : "Copy citation");
      expect(panel.match(/aria-pressed=/g)).toHaveLength(view.rows.length);
      for (const row of view.rows) {
        expect(panel).toContain(row.name);
        expect(panel).toContain(row.display);
      }
      const selected = view.rows[0];
      expect(panel).toContain('href="' + selected.link + '"');
      for (const source of selected.sources) expect(panel).toContain('href="' + source.url + '"');
      for (const format of extensions) expect(panel).toContain('href="' + observationUrl(locale, view, format) + '"');
      if (!id) for (const page of hub.pages) expect(panel).toContain('value="' + page.id + '"');
    }
  });

  test(locale + " legacy catalogue and per-dataset exports advertise the matching manifest", async () => {
    const { hub, datasets } = dataFor(locale);
    const related = (id?: string) => '<' + absoluteUrl(endpoint + "?locale=" + locale + (id ? "&dataset=" + id : "")) +
      '>; rel="related"; type="application/json"';
    const index = await catalogue(new Request(absoluteUrl("/api/data/" + locale)), { params: Promise.resolve({ locale }) });
    expect(index.headers.get("link")).toBe(related());
    for (const data of datasets) {
      const { id } = hub.pages.find(p => p.url === data.slug)!;
      for (const ext of extensions) {
        const params = Promise.resolve({ locale, file: fileName(data, ext) });
        const response = await dataFile(new Request(absoluteUrl(downloadUrl(data, ext))), { params });
        expect(response.headers.get("link")).toBe(related(id));
        expect(response.headers.get("access-control-expose-headers")).toBe("Link");
        expect(response.headers.get("content-type")).toContain(formats[ext]);
      }
    }
  });
}

test("permalinks resolve the same evidence in both languages and preserve the original receipt", async () => {
  const { measures } = await manifest("fr");
  for (const { url } of measures) {
    const { dataset, metric, rows } = await readPage(url);
    const row = rows[0];
    const query = { dataset, metric, edition, key: row.key };
    const en = await readPage(observationUrl("en", query));
    expect(en.rows).toHaveLength(1);
    expect(en.rows[0]).toMatchObject({ key: row.key, sources: row.sources, batch: row.batch });
    const receipt = JSON.parse(batchBytes(row.batch, observationsDir)) as Publication;
    const fact = receipt.changes
      .filter(change => change.dataset === dataset && change.metric === metric)
      .flatMap(change => change.facts)
      .find(item => item.key === row.key);
    if (!fact) throw new Error(`Missing receipt fact for ${dataset}/${metric}/${row.key}`);
    if (isMoney(fact.value)) {
      expect(row).toMatchObject({ value: fact.value.fr.value, currency: fact.value.fr.currency });
      expect(en.rows[0]).toMatchObject({ value: fact.value.en.value, currency: fact.value.en.currency });
    } else {
      expect(en.rows[0].value).toEqual(row.value);
    }
    expect(en.link).toBe(pageUrl("en", dataset) + new URL(row.link).hash);
    expect(en.rows[0].link).toBe(en.link);
    expect(en.next).toBeNull();
  }
  for (const ref of new Set([versions[0], edition])) {
    const receipt = get(endpoint + "?receipt=" + ref);
    expect(receipt.headers.get("cache-control")).toContain("immutable");
    const text = await receipt.text();
    expect(hash(text)).toBe(ref);
    const { dataset, metric, facts } = JSON.parse(text).changes[0];
    const query = { dataset, metric, edition: ref, key: facts[0].key };
    const original = await readPage(observationUrl("fr", query));
    expect(original.rows[0]).toMatchObject({ batch: ref, value: facts[0].value, key: facts[0].key });
  }
});

test("unknown selections cannot silently display the latest page or another dataset", async () => {
  const { measures } = await manifest("fr");
  const { dataset, metric, url } = measures[0];
  const other = measures.find(m => m.dataset !== dataset)!;
  const { rows } = await readPage(url);
  const selected = "dataset=" + dataset + "&metric=" + metric;
  const key = "&key=" + rows[0].key;
  const unknown = "0".repeat(64);
  const cases = [
    [400, ["locale=de", "edition=oops", "receipt=oops", "receipt=" + edition + "&locale=en", "metric=" + metric,
      "format=csv", selected + "&format=xml", selected + "&page=0", selected + "&page=1.5", selected + "&metric=" + metric,
      selected + "&q=" + "a".repeat(97), selected + "&extra=1", selected + key + "&q=test", selected + key + "&page=1"]],
    [404, ["dataset=unknown", "receipt=" + unknown, "edition=" + unknown, selected + "&key=missing-key",
      "dataset=" + other.dataset + "&metric=" + metric]],
  ] as const;
  for (const [status, queries] of cases) for (const query of queries) {
    const response = get(endpoint + "?" + query);
    expect(response.status).toBe(status);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-robots-tag")).toContain("noindex");
  }
  const empty = await readPage(url + "&q=no-matching-observation-000000");
  expect(empty).toMatchObject({ rows: [], total: 0, next: null });
});

const sample: Measure = {
  dataset: "coding-agents", metric: "example", precision: 2,
  label: ["Test", "Test"], unit: ["", ""], description: ["Test", "Test"],
};
function publication(valueType: Measure["valueType"], ...values: FactValue[]): Publication {
  return {
    v: 2, parent: null, context: {}, proofs: {},
    changes: [{
      ...sample, valueType,
      facts: values.map((value, i) => ({ key: String(i), name: ["Nom", "Name"], value, sources: [] })),
    }],
  };
}
const fr = { value: 24, currency: "EUR", tax: "ttc" } as const;
const en = { value: 20, currency: "USD" } as const;

test("the store rejects invalid values and type drift within and across batches", () => {
  const invalid: [Measure["valueType"], unknown[]][] = [
    [undefined, ["24", Infinity, null, { fr, en }]],
    ["text", ["", " \n", ["", "MIT"], ["MIT", "\t"], ["MIT"], ["MIT", "MIT", "MIT"], 24]],
    ["localized_money", [
      24, { fr }, { en }, { fr, en, de: en }, { fr: { ...fr, currency: "USD" }, en },
      { fr, en: { ...en, currency: "ZZZ" } }, { fr: { ...fr, tax: undefined }, en },
      { fr, en: { ...en, tax: "bad" } }, { fr: { ...fr, value: NaN }, en },
      { fr, en: { ...en, value: Infinity } },
    ]],
  ];
  for (const [type, values] of invalid)
    for (const value of values)
      expect(() => addPublication(new Map(), publication(type, value as FactValue), edition)).toThrow("Invalid observation");
  const groups = new Map();
  addPublication(groups, publication(undefined, 42), edition);
  addPublication(groups, publication("number", 43), edition);
  expect(() => addPublication(groups, publication("text", "MIT"), edition)).toThrow("Changed observation type");
  expect(() => addPublication(new Map(), publication("text", "MIT", 1), edition)).toThrow();
});

test("localized receipts select the right language, price order and export columns offline", () => {
  const root = mkdtempSync(join(tmpdir(), "observation-values-"));
  try {
    const dir = join(root, "content/data-series/observations");
    mkdirSync(dir, { recursive: true });
    const pub = publication("localized_money", { fr, en }, {
      fr: { ...fr, value: 20, tax: "ht" }, en: { ...en, value: 25, tax: "excl" },
    });
    pub.changes.push({ ...publication(undefined, 24, 12).changes[0], metric: "numeric" });
    pub.changes.push({ ...publication("text", "MIT", ["Propriétaire", "Proprietary"]).changes[0], metric: "license" });
    const raw = JSON.stringify(pub) + "\n";
    const ref = hash(raw);
    writeFileSync(join(dir, ref + ".json"), raw);
    writeFileSync(join(dir, "index.json"), JSON.stringify([ref]));
    const collection = readObservations(ref, dir)!;
    const query = { dataset: sample.dataset, metric: sample.metric, edition: ref };
    for (const locale of locales) {
      const numeric = selectView(collection, locale, { ...query, metric: "numeric" })!;
      expect(numeric).not.toHaveProperty("valueType");
      expect(JSON.stringify(numeric.rows[1])).toBe(JSON.stringify({
        key: "1", name: locale === "fr" ? "Nom" : "Name", value: 12, display: "12",
        batch: ref, width: 50, sources: [], related: [],
      }));
      const rows = selectView(collection, locale, { ...query, metric: "license" })!.rows;
      const label = locale === "fr" ? "Propriétaire" : "Proprietary";
      expect(rows.map(r => r.value)).toEqual(["MIT", label]);
      expect(rows[1].display).toBe(label);
      expect(rows[1].width).toBeUndefined();
    }
    expect(selectView(collection, "fr", query)!.rows.map(r => r.display)).toEqual(["24 EUR TTC", "20 EUR HT"]);
    expect(selectView(collection, "en", query)!.rows.map(r => r.display)).toEqual(["25 USD EXCL", "20 USD"]);
    // Load the actual route in a separate process rooted at the temporary receipt store.
    const route = join(import.meta.dir, "../app/api/data-series/observations/route.ts");
    const run = Bun.spawnSync([process.execPath, "-e", `
      import { GET } from ${JSON.stringify(route)};
      for (const path of ${JSON.stringify([
        observationUrl("en", { ...query, key: "0" }), observationUrl("fr", query, "csv"),
        observationUrl("en", query, "md"), observationUrl("fr", { ...query, metric: "license" }, "csv"),
      ])}) console.log(JSON.stringify(await GET(new Request("https://example.org" + path)).text()));
    `], { cwd: root });
    expect(run.exitCode, run.stderr.toString()).toBe(0);
    const [json, csv, md, text] = run.stdout.toString().trim().split("\n").map(line => JSON.parse(line));
    expect(JSON.parse(json).rows[0]).toMatchObject(en);
    expect(JSON.parse(json).rows[0]).not.toHaveProperty("tax");
    expect(csv).toContain('"24","EUR","ttc"');
    expect(md).toContain("25 | USD | excl");
    expect(text).toContain('"Propriétaire"');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
