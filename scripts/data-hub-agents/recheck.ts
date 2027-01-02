import { isDeepStrictEqual, parseArgs } from "node:util";
import { batchBytes, readRevisions } from "../../src/lib/enterprise-series-store";
import { observationsDir } from "../../src/lib/observation-store";
import type { Publication } from "../../src/lib/observations";
import { editorial, normalizeFact } from "./connector";
import { subscriptionCapture } from "./subscriptions";
import { registry } from "./observations";
import { capture, storeCapture } from "./capture";

async function primary(url: string) {
  return (await capture(url, subscriptionCapture(url))).body.toString("utf8");
}

export async function recheck(pub: Publication, read = primary) {
  const live = new Map<string, string>();
  for (const { metric, dataset, facts, ...metadata } of pub.changes) {
    const connector = registry.get(metric);
    if (!connector || connector.dataset !== dataset) throw Error("Unregistered measure");
    const { extract, ...definition } = connector;
    if (!isDeepStrictEqual(definition, { metric, dataset, ...metadata })) throw Error("Measure changed");
    for (const { sources } of facts)
      for (const url of sources) {
        if (!Object.hasOwn(pub.proofs, url) || !url.startsWith("https://")) throw Error("Unverified source");
        if (!live.has(url)) live.set(url, await read(url));
      }
    const blocked = new Set<string>();
    const rows = extract({
      rows: editorial(dataset),
      hold: (key) => {
        blocked.add(key);
      },
      read: (url) => {
        if (!live.has(url)) throw Error("Source outside selection");
        return live.get(url)!;
      },
    });
    const byKey = new Map(rows.map((row) => [row.key, normalizeFact(row)]));
    if (rows.length !== byKey.size) throw Error("Ambiguous measurement");
    for (const fact of facts)
      if (blocked.has(fact.key) || !isDeepStrictEqual(fact, byKey.get(fact.key)))
        throw Error("Changed observation " + metric + "/" + fact.key);
  }
  return live.size;
}

if (import.meta.main) {
  const versions = readRevisions(observationsDir);
  const { values, positionals: refs } = parseArgs({
    args: Bun.argv.slice(2),
    allowPositionals: true,
    options: { "require-country": { type: "string" }, "require-currency": { type: "string" },
      store: { type: "boolean" } },
  });
  const requireCountry = values["require-country"];
  const requireCurrency = values["require-currency"];
  if ((requireCountry !== undefined && requireCountry !== "FR") ||
      (requireCurrency !== undefined && requireCurrency !== "EUR")) throw Error("Expected FR / EUR");
  if (!refs.length || !refs.every((ref) => versions.includes(ref)))
    throw Error("Expected published batch digests");
  for (const ref of refs) {
    const pub: Publication = JSON.parse(batchBytes(ref, observationsDir));
    const readings = new Map<string, Awaited<ReturnType<typeof capture>>>();
    const sources = await recheck(pub, async url => {
      const reading = await capture(url, { requireCountry, requireCurrency, ...subscriptionCapture(url) });
      if (values.store) readings.set(url, reading);
      return reading.body.toString("utf8");
    });
    // Default rechecks are read-only. Write only after the entire batch agrees.
    for (const [url, reading] of readings) {
      const ids = pub.changes.flatMap(change => change.facts.flatMap(fact =>
        fact.sources.includes(url) ? fact.related ?? [] : []));
      storeCapture(reading, ids);
    }
    console.log(JSON.stringify({ ref, sources }));
  }
}
