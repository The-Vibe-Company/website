import { join } from "node:path";
import { fold, matcher } from "./data-search";
import { batchBytes, readRevisions } from "./enterprise-series-store";
import type { Fact, Language, Measure, Option, Proof, Publication, Query, View } from "./observations";
import { DATA_HUBS } from "./site";

export const observationsDir = join(process.cwd(), "content/data-series/observations");
export type RecordFact = Fact & { batch: string; evidence: Record<string, Proof> };
export type Group = Measure & { rows: Map<string, RecordFact> };
export type Groups = Map<string, Group>;
export function addPublication(groups: Groups, pub: Publication, ref: string) {
  for (const { facts, ...measure } of pub.changes) {
    const rows = groups.get(measure.metric)?.rows ?? new Map<string, RecordFact>();
    for (const fact of facts) rows.set(fact.key, { ...fact, batch: ref, evidence: pub.proofs });
    groups.set(measure.metric, { ...measure, rows });
  }
}

export function optionsFor(groups: Groups, locale: Language): Option[] {
  return DATA_HUBS[locale].pages.flatMap(({ id, title }) =>
    [...groups.values()]
      .filter((g) => g.dataset === id)
      .map((g) => ({
        dataset: id,
        title,
        metric: g.metric,
        label: g.label[locale === "fr" ? 0 : 1],
        count: g.rows.size,
      })),
  );
}
const pageSize = 8;
function indexGroup(group: Group) {
  const sorted = [...group.rows.values()].sort(
    (a, b) => (b.year ?? 0) - (a.year ?? 0) || b.value - a.value || (a.key < b.key ? -1 : 1),
  );
  const words = sorted.map((row) => fold([row.key, ...row.name, row.year, ...(row.related ?? [])].join(" ")));
  const max = sorted.reduce((m, r) => Math.max(m, r.value), 0);
  return { sorted, words, max, group };
}
type Collection = { edition: string; groups: Groups; index: Map<string, ReturnType<typeof indexGroup>> };
let latest: Collection | undefined;
export function readObservations(edition?: string, dir = observationsDir): Collection | null {
  const refs = readRevisions(dir);
  const target = edition ?? refs.at(-1);
  if (!target || !refs.includes(target)) return null;
  if (dir === observationsDir && latest?.edition === target) return latest;
  const groups: Groups = new Map();
  for (const ref of refs) {
    addPublication(groups, JSON.parse(batchBytes(ref, dir)), ref);
    if (ref === target) break;
  }
  const index = new Map([...groups].map(([key, group]) => [key, indexGroup(group)]));
  const collection = { edition: target, groups, index };
  if (dir === observationsDir && refs.at(-1) === target) latest = collection;
  return collection;
}

export function selectView(collection: Collection, locale: Language, query: Query): View | null {
  const found = collection.index.get(query.metric);
  if (!found || found.group.dataset !== query.dataset || query.edition !== collection.edition) return null;
  const { group, sorted, words, max } = found;
  const { page = 1, key, q } = query;
  const match = matcher(q ?? "");
  const single = key ? group.rows.get(key) : undefined;
  if (key && !single) return null;
  const result = single ? [single] : q ? sorted.filter((_, i) => match(words[i])) : sorted;
  const total = result.length,
    pages = Math.max(1, Math.ceil(total / pageSize));
  if (!Number.isSafeInteger(page) || page < 1 || page > pages) return null;
  const l = locale === "fr" ? 0 : 1;
  const unit = group.unit[l];
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: group.precision });
  return {
    ...query,
    page,
    total,
    pages,
    unit,
    label: group.label[l],
    description: group.description[l],
    rows: result.slice((page - 1) * pageSize, page * pageSize).map((row) => {
      const display =
        group.format === "date"
          ? String(row.value).replace(/^(....)(..)(..)$/, "$1-$2-$3")
          : number.format(row.value) + (unit ? " " + unit : "");
      return {
        key: row.key,
        name: row.name[l],
        year: row.year,
        value: row.value,
        display,
        batch: row.batch,
        width: group.format === "date" || !max ? undefined : (100 * row.value) / max,
        sources: row.sources.map((url) => ({ url, ...row.evidence[url] })),
        related: row.related ?? [],
      };
    }),
  };
}

export function initialView(locale: Language, dataset?: string) {
  const collection = readObservations();
  if (!collection) throw Error("No published observations");
  const options = optionsFor(collection.groups, locale).filter((o) => !dataset || o.dataset === dataset);
  const first = options[0];
  if (!first) throw Error("Missing observation series for " + dataset);
  const view = selectView(collection, locale, {
    dataset: first.dataset,
    metric: first.metric,
    edition: collection.edition,
  })!;
  return { options, view };
}
