import { Database } from "bun:sqlite";
import { lstatSync, realpathSync } from "node:fs";
import { basename, dirname, join, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { moneyOf } from "../../src/lib/data-format";
import { publicDataFor, type Stat } from "../../src/lib/data-hub";
import { fold } from "../../src/lib/data-search";
import { cellKey, metric, seriesId, sourceLink, technologies, type Coordinate } from "../../src/lib/enterprise-series";
import { readSeries, revisionPattern } from "../../src/lib/enterprise-series-store";
import { readObservations } from "../../src/lib/observation-store";
import { fragment, keyPattern, validValue, isMoney, type FactValue, type Duo, type Proof } from "../../src/lib/observations";

type Locale = "fr" | "en";
type Hubs = Record<Locale, ReturnType<typeof publicDataFor>>;
const locales = ["fr", "en"] as const;
const limit = 25;

function day(value: string) {
  return /^\d{4}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
}

function sourceKey(raw: string) {
  const url = new URL(raw);
  if (url.protocol !== "https:" || url.username || url.password) throw Error("Invalid source URL");
  // Several vendors list the same page with and without the final slash.
  return url.href.replace(/\/$/, "");
}

function validate(hubs: Hubs) {
  const french = new Map<string, { dataset: string; row: Stat }>();
  for (const locale of locales) {
    const seen = new Set<string>();
    const { hub, datasets } = hubs[locale];
    if (!datasets.length || hub.pages.length !== datasets.length ||
        new Set(hub.pages.map(p => p.id)).size !== datasets.length) throw Error("Invalid hub index");
    for (const [i, data] of datasets.entries()) {
      const { id: dataset, url, checkedAt } = hub.pages[i];
      const sources = new Set(data.methodology.sources.map(sourceKey));
      const rows = data.chapters.flatMap(c => c.stats);
      if (data.locale !== locale || data.slug !== url || data.version !== checkedAt ||
          !day(checkedAt) || !rows.length || data.statsCount !== rows.length ||
          data.sourcesCount !== new Set(data.methodology.sources).size) throw Error("Invalid dataset " + url);
      for (const row of rows) {
        const { id } = row;
        if (!id || /[\s?#]/.test(id) || seen.has(id)) throw Error("Invalid or duplicate ID " + id);
        seen.add(id);
        if (!row.source.trim() || !sources.has(sourceKey(row.url)) || !day(row.checkedAt) ||
            row.checkedAt > data.version || !row.figure.trim() || !row.label.trim()) throw Error("Invalid row " + id);
        if (locale === "fr") {
          french.set(id, { dataset, row });
          continue;
        }
        const match = french.get(id);
        if (!match || dataset !== match.dataset) throw Error("Unpaired row " + id);
        const fr = match.row;
        const a = moneyOf(fr.unit), b = moneyOf(row.unit);
        const regional = a && b && a.currency !== b.currency && fr.country !== row.country;
        if (fr.year !== row.year || (!regional &&
           (fr.valueInput !== row.valueInput || fr.valueOutput !== row.valueOutput))) {
          throw Error("Conflicting translations " + id);
        }
      }
    }
    if (seen.size !== french.size) throw Error("Missing English rows");
  }
}

type Hit = {
  dataset: string; id: string; source: string; url: string; checkedAt: string;
} & (
  | { locale: Locale; path: string; label: string; figure: string }
  | { locale: null; value: number; flag: string; request: Coordinate & { v: 1; metric: typeof metric; expected: string } }
  | {
      locale: null; value: FactValue; year?: number; name: Duo; label: Duo; unit: Duo;
      paths: Record<Locale, string>; sources: (Proof & { url: string })[]; related: string[];
      request: { v: 2; dataset: string; metric: string; key: string; expected: string };
    }
);

function* observationHits(hubs: Hubs, collection: NonNullable<ReturnType<typeof readObservations>>) {
  const { edition, groups } = collection;
  if (!revisionPattern.test(edition)) throw Error("Invalid observation edition");
  for (const [measure, group] of groups) {
    const { dataset, label, unit } = group;
    const fr = hubs.fr.hub.pages.find(p => p.id === dataset);
    const en = hubs.en.hub.pages.find(p => p.id === dataset);
    if (!fr || !en || measure !== group.metric || !keyPattern.test(measure)) {
      throw Error("Invalid observation metric " + measure);
    }
    for (const [key, row] of group.rows) {
      const { name, value, year, batch, related = [] } = row;
      // A raw key can also be a public editorial ID or belong to several metrics.
      const id = measure + ":" + key;
      if (row.key !== key || !keyPattern.test(key) || !revisionPattern.test(batch) ||
          !validValue(group, value) || (year !== undefined && !Number.isInteger(year)) ||
          name.length !== 2 || name.some(n => !n.trim()) || !row.sources.length) {
        throw Error("Invalid observation " + id);
      }
      const sources = row.sources.map(url => {
        const proof = row.evidence[url];
        sourceKey(url);
        if (!proof || !revisionPattern.test(proof.digest) || !Number.isFinite(Date.parse(proof.capturedAt))) {
          throw Error("Invalid observation evidence " + id);
        }
        return { ...proof, url };
      });
      const anchor = fragment({ dataset, metric: measure, key, edition });
      yield {
        dataset, id, locale: null, value, year, name, label, unit, related, sources,
        source: new URL(sources[0].url).hostname, url: sources[0].url, checkedAt: sources[0].capturedAt,
        paths: { fr: fr.url + anchor, en: en.url + anchor },
        request: { v: 2, dataset, metric: measure, key, expected: batch },
      } satisfies Hit;
    }
  }
}

/** Rebuild a disposable index off the publication path, replacing an earlier index atomically. */
export function buildCatalogue(
  path: string,
  hubs: Hubs = { fr: publicDataFor("fr"), en: publicDataFor("en") },
  enterprise?: ReturnType<typeof readSeries>,
  collection = enterprise === null ? null : readObservations(),
) {
  const target = join(realpathSync(dirname(path)), basename(path));
  const root = realpathSync(resolve(import.meta.dir, "../.."));
  if (target.startsWith(root + sep) || lstatSync(target, { throwIfNoEntry: false })?.isSymbolicLink()) {
    throw Error("Choose a local database outside the checkout");
  }
  validate(hubs);
  const series = enterprise === undefined ? readSeries() : enterprise;
  const db = new Database(target, { create: true, strict: true });
  try {
    return db.transaction(() => {
      if (db.query("SELECT 1 FROM sqlite_schema WHERE type='table' AND name != 'hub_catalogue'").get()) {
        throw Error("Refusing to overwrite an unrelated database");
      }
      db.exec(`
        DROP TABLE IF EXISTS hub_catalogue;
        CREATE TABLE hub_catalogue (
          dataset TEXT, id TEXT, locale TEXT, year INTEGER, geo TEXT, tech TEXT, size TEXT, metric TEXT, key TEXT,
          words TEXT NOT NULL, detail TEXT NOT NULL, PRIMARY KEY(dataset, id, locale)
        ) STRICT, WITHOUT ROWID;
      `);
      const insert = db.prepare("INSERT INTO hub_catalogue VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
      let editorial = 0;
      for (const locale of locales) {
        const { hub, datasets } = hubs[locale];
        for (const [i, data] of datasets.entries()) {
          const dataset = hub.pages[i].id;
          for (const row of data.chapters.flatMap(c => c.stats)) {
            const { id, label, figure, source, url, checkedAt, model, provider, note } = row;
            const hit: Hit = { dataset, id, locale, path: data.slug + "#" + id, label, figure, source, url, checkedAt };
            const words = fold([id, label, figure, model, provider, source, note].join(" "));
            insert.run(dataset, id, locale, row.year, null, null, null, null, null, words, JSON.stringify(hit));
            editorial++;
          }
        }
      }
      for (const [id, row] of series?.rows ?? []) {
        const { geo, tech, size, year, value, flag, checkedAt, batch } = row;
        if (cellKey(row) !== id || !revisionPattern.test(batch) || !Number.isFinite(Date.parse(checkedAt)) ||
            !Number.isFinite(value) || value < 0 || value > 100) throw Error("Invalid observation " + id);
        const hit: Hit = {
          dataset: seriesId, id, locale: null, value, flag, source: "Eurostat", url: sourceLink(row), checkedAt,
          request: { v: 1, metric, geo, tech, size, year, expected: batch },
        };
        const words = fold([id, metric, hit.source, ...technologies[tech]].join(" "));
        insert.run(seriesId, id, "", year, geo, tech, size, metric, null, words, JSON.stringify(hit));
      }
      let observations = 0;
      if (collection) {
        for (const hit of observationHits(hubs, collection)) {
          const { dataset, id, label, name, year, value, unit, related, sources, request } = hit;
          const terms = isMoney(value)
            ? [value.fr.value, value.fr.currency, value.fr.tax, value.en.value, value.en.currency, value.en.tax]
            : Array.isArray(value) ? value : [value];
          const words = fold([dataset, id, ...label, ...name, year, ...terms, ...unit, ...related, ...sources.map(s => s.url)].join(" "));
          insert.run(dataset, id, "", year ?? null, null, null, null, request.metric, request.key, words, JSON.stringify(hit));
          observations++;
        }
      }
      db.exec(`
        CREATE INDEX by_id ON hub_catalogue (id);
        CREATE INDEX by_metric ON hub_catalogue (metric, key);
        CREATE INDEX by_key ON hub_catalogue (key);
        CREATE INDEX by_geo ON hub_catalogue (geo, year, tech, size);
        CREATE INDEX by_year ON hub_catalogue (year, tech, size);
        CREATE INDEX by_locale ON hub_catalogue (locale, dataset);
      `);
      return {
        editorial, observations: series?.rows.size ?? 0, edition: series?.edition ?? null,
        v2: { observations, edition: collection?.edition ?? null },
      };
    }).immediate();
  } finally {
    db.close();
  }
}

const facets = ["dataset", "id", "locale", "geo", "size", "tech", "year", "metric", "key"] as const;
type Query = Partial<Record<typeof facets[number] | "q", string>> & { page?: number };

export function queryCatalogue(path: string, query: Query = {}) {
  const page = query.page ?? 1;
  if (page < 1 || !Number.isSafeInteger(page) || !Number.isSafeInteger(page * limit)) throw Error("Invalid page");
  const clauses: string[] = [], params: string[] = [];
  for (const field of facets) {
    const value = query[field];
    if (value === undefined) continue;
    clauses.push(field + " = ?");
    params.push(value);
  }
  for (const term of fold(query.q ?? "").split(/\s+/).filter(Boolean)) {
    clauses.push("instr(words, ?) > 0");
    params.push(term);
  }
  const where = clauses.length ? " WHERE " + clauses.join(" AND ") : "";
  const db = new Database(path, { readonly: true, strict: true });
  try {
    return db.transaction(() => {
      const { total } = db.query<{ total: number }, string[]>(
        "SELECT count(*) AS total FROM hub_catalogue" + where,
      ).get(...params)!;
      const rows = db.query<{ detail: string }, (string | number)[]>(
        "SELECT detail FROM hub_catalogue" + where + " ORDER BY dataset, id, locale LIMIT ? OFFSET ?",
      ).all(...params, limit, (page - 1) * limit).map(({ detail }) => JSON.parse(detail) as Hit);
      return { total, page, nextPage: page * limit < total ? page + 1 : null, rows };
    })();
  } finally {
    db.close();
  }
}

if (import.meta.main) {
  const options = Object.fromEntries([...facets, "q", "page", "build", "query"].map(k => [k, { type: "string" as const }]));
  const { values: { build, query, page, ...filters } } = parseArgs({ options, args: Bun.argv.slice(2) });
  if (build && query === undefined && page === undefined && !Object.keys(filters).length) {
    console.log(JSON.stringify(buildCatalogue(build)));
  } else if (query && build === undefined) {
    console.log(JSON.stringify(queryCatalogue(query, { ...filters, page: Number(page ?? 1) })));
  } else throw Error("Use --build <db> or --query <db> [--dataset key --id key --metric metric --key key --q text --locale fr|en --geo code --size class --tech key --year yyyy --page n]");
}
