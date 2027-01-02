import { isDeepStrictEqual } from "node:util";
import { batchBytes, readRevisions } from "../../src/lib/enterprise-series-store";
import { observationsDir } from "../../src/lib/observation-store";
import type { Publication } from "../../src/lib/observations";
import { editorial, normalizeFact } from "./connector";
import { registry } from "./observations";

// Run only after trusted-base classification, in the clean candidate. HTML
// includes volatile markup, so compare extracted facts, including their units,
// identities and sources. Never follow an arbitrary redirect or save this read.
async function primary(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30000), redirect: "error" });
  if (res.status !== 200 || !res.body) throw Error("Source unavailable " + url);
  const bytes: Uint8Array[] = [];
  let size = 0;
  const reader = res.body.getReader();
  while (true) {
    const { value: chunk, done } = await reader.read();
    if (done) break;
    size += chunk.byteLength;
    if (size > 32 * 1024 * 1024) {
      await reader.cancel();
      throw Error("Oversized source " + url);
    }
    bytes.push(chunk);
  }
  return Buffer.concat(bytes).toString("utf8");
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
  const refs = Bun.argv.slice(2);
  if (!refs.length || !refs.every((ref) => versions.includes(ref)))
    throw Error("Expected published batch digests");
  for (const ref of refs) {
    const pub = JSON.parse(batchBytes(ref, observationsDir));
    console.log(JSON.stringify({ ref, sources: await recheck(pub) }));
  }
}
