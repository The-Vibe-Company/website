import { readFileSync } from "node:fs";
import { join } from "node:path";
import { hash } from "../../src/lib/enterprise-series-store";
import type { Proof } from "../../src/lib/observations";
import { archive } from "./connector";
import { rules } from "./citation-rules";

export type CitationRule = {
  id: string;
  dataset: string;
  metric: string;
  key: string;
  figureIds: string[];
  sourceUrl: string;
  archive: Proof;
  fixturePath: string;
  sha256: string;
  passage?: string; // Omit when the fixture itself is the exact passage.
  extractor: RegExp; // Exactly one match, with the value in group 1.
  value: string | number;
};

export function verifyCitationRules(selection = rules) {
  const ids = new Set<string>();
  for (const rule of selection) {
    const { id, extractor, value } = rule;
    if (ids.has(id) || !rule.figureIds.length ||
        [id, rule.dataset, rule.metric, rule.key, ...rule.figureIds].some(s => !s.trim()))
      throw Error(id + ": invalid citation identity");
    ids.add(id);
    if (!rule.archive?.digest || !rule.archive.capturedAt || !rule.sourceUrl)
      throw Error(id + ": missing archive link");
    if (!/^(?:(?:prix-history|coding-agents)\/)?[\w.-]+\.(html|txt|md)$/.test(rule.fixturePath)) throw Error(id + ": invalid fixture path");
    const bytes = readFileSync(join(import.meta.dir, "citation-rules", rule.fixturePath));
    if (hash(bytes) !== rule.sha256) throw Error(id + ": fixture checksum");
    const extract = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const { body } = archive(rule.sourceUrl, rule.archive);
    if (!body.includes(extract)) throw Error(id + ": extract absent from archive");
    const passage = rule.passage ?? extract;
    if (!passage.trim() || !extract.includes(passage)) throw Error(id + ": missing passage");
    const pattern = new RegExp(extractor.source, extractor.flags.replace("g", "") + "g");
    const matches = [...passage.matchAll(pattern)];
    const raw = matches[0]?.[1];
    if (matches.length !== 1 || !raw?.trim() ||
        (typeof value === "number" ? !Number.isFinite(value) || Number(raw) !== value : raw !== value))
      throw Error(id + ": extracted value mismatch");
  }
  return ids.size;
}

if (import.meta.main) console.log(`[ok] ${verifyCitationRules()} citations replayed offline`);
