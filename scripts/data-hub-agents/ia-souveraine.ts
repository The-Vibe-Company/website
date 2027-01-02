import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { hash } from "../../src/lib/enterprise-series-store";
import type { Stat } from "../../src/lib/data-hub";
import { archive, type Connector, type Rows } from "./connector";
import { aliceRecoqueRank, evidence, type SovereignEvidence } from "./citation-rules/ia-souveraine";

const dataset = "ia-souveraine";
const locales = ["fr", "en"] as const;

export function sovereignEditorial(): Rows {
  function read(locale: "fr" | "en"): Stat[] {
    const file = JSON.parse(readFileSync(join("content/data", dataset, locale + ".json"), "utf8"));
    return file.chapters.flatMap((chapter: { stats: Stat[] }) => chapter.stats);
  }
  return { fr: read("fr"), en: read("en") };
}

export function sourceNumber(raw: string): number {
  const words: Record<string, number> = { triple: 3, seven: 7, Neuf: 9, first: 1, second: 2 };
  if (Object.hasOwn(words, raw)) return words[raw];
  const token = raw.replaceAll("&nbsp;", " ");
  if (/^\d+(?:,\d{1,2})?$/.test(token)) return Number(token.replace(",", "."));
  if (/^\d{1,3}(?:,\d{3})+$/.test(token)) return Number(token.replaceAll(",", ""));
  if (/^\d{1,3}(?:[ \u00a0\u202f]\d{3})+$/.test(token)) return Number(token.replace(/[ \u00a0\u202f]/g, ""));
  if (/^\d+\.\d+$/.test(token)) return Number(token);
  throw Error("Unsupported source number: " + raw);
}

// These captures need original bytes (PDF) or a specific archived same-site
// redirect (Bpifrance). Both paths are limited to this page's explicit pins.
export function specialSource(rule: SovereignEvidence): Buffer {
  const dir = join("data-archive/sources", hash(rule.sourceUrl));
  type Capture = {
    original_url: string; final_url: string; http_status: number;
    file: string; content_sha256: string; captured_at: string;
  };
  const meta: Capture & { history: Capture[] } = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8"));
  const pin = [meta, ...meta.history].find((entry) =>
    entry.content_sha256 === rule.archive.digest && entry.captured_at === rule.archive.capturedAt);
  if (!pin || pin.original_url !== rule.sourceUrl || pin.http_status !== 200 ||
      pin.final_url !== (rule.redirect ?? rule.sourceUrl) ||
      !/^\d{4}-\d{2}-\d{2}(?:-\d{3})?\.html\.gz$/.test(pin.file))
    throw Error(rule.id + ": invalid archive pin");
  const bytes = gunzipSync(readFileSync(join(dir, pin.file)), { maxOutputLength: 32 * 1024 * 1024 });
  if (hash(bytes) !== rule.archive.digest) throw Error(rule.id + ": archive checksum");
  return bytes;
}

export function pinnedSource(rule: SovereignEvidence): string {
  if (rule.pdf || rule.redirect) return specialSource(rule).toString("utf8");
  return archive(rule.sourceUrl, rule.archive).body;
}

export function readFixture(rule: Pick<SovereignEvidence, "fixturePath">): Buffer {
  return readFileSync(join(import.meta.dir, "citation-rules", rule.fixturePath));
}

export function verifyExtract(rule: Pick<SovereignEvidence, "id" | "sha256">, bytes: Buffer, source: string) {
  if (hash(bytes) !== rule.sha256) throw Error(rule.id + ": fixture checksum");
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  if (!source.includes(text)) throw Error(rule.id + ": extract absent from archive");
  return text;
}

function tokens(rule: Pick<SovereignEvidence, "id" | "parts">, text: string): string[] {
  return rule.parts.map(([pattern, expected]) => {
    const matches = [...text.matchAll(new RegExp(pattern.source, "g"))];
    if (matches.length !== 1 || matches[0][1] !== expected) throw Error(rule.id + ": source token mismatch");
    return matches[0][1];
  });
}

// pdftotext -layout preserves the supplier column. It is 37 characters
// on the opening page and 40 on the continuation page of this edition.
export function catalogueCounts(text: string) {
  const decisions = new Map<string, { provider: string; start: string }>();
  const pages = text.split("\f");
  if (pages.length !== 2) throw Error("Unexpected SecNumCloud table layout");
  for (const [page, width] of [37, 40].entries()) {
    const table = pages[page].split("recommandation")[1];
    if (!table) throw Error("Missing SecNumCloud table header");
    let precedingProvider = "";
    for (const line of table.split("\n")) {
      const provider = line.slice(0, width).trim();
      const dates = [...line.matchAll(/\b\d{2}\/\d{2}\/\d{4}\b/g)];
      if (dates.length) {
        const decision = line.match(/\d{2}\/\d{2}\/\d{4} +\d{2}\/\d{2}\/\d{4} +(\d+)\s*$/);
        const supplier = provider && precedingProvider ? precedingProvider + " " + provider : provider || precedingProvider;
        if (!decision || dates.length !== 2 || !supplier || decisions.has(decision[1]))
          throw Error("Invalid SecNumCloud decision row");
        decisions.set(decision[1], { provider: supplier, start: dates[0][0] });
        precedingProvider = "";
      } else {
        precedingProvider = provider;
      }
    }
  }
  const records = [...decisions.values()];
  return {
    services: records.length,
    providers: new Set(records.map(({ provider }) => provider)).size,
    startsIn2026: records.filter(({ start }) => start.endsWith("/2026")).length,
  };
}

const monthNames: Record<string, [string, string]> = {
  February: ["02", "février"],
  August: ["08", "août"],
  December: ["12", "décembre"],
};

function dateValue(raw: string) {
  const match = /^(?:(\d{1,2}) )?(February|August|December) (\d{4})$/.exec(raw);
  if (!match) throw Error("Unexpected Commission timeline date: " + raw);
  const [, day, month, year] = match;
  const [number, french] = monthNames[month];
  const capitalized = french[0].toUpperCase() + french.slice(1);
  return {
    year: Number(year),
    iso: year + "-" + number + (day ? "-" + day.padStart(2, "0") : ""),
    figures: day ? [day + " " + french + " " + year, month + " " + day + ", " + year]
      : [capitalized + " " + year, month + " " + year],
  };
}

const cnilRounding = {
  factor: 0.000001,
  to_unit: "million EUR",
  rounding: "half-up",
  storage_decimals: 2,
  display_decimals: 1,
} as const;

function readValues(rule: SovereignEvidence, text: string) {
  const raw = tokens(rule, text);
  if (rule.id >= "souv-18" && rule.id <= "souv-21") {
    const displayedDate = dateValue(raw[0]);
    let date = displayedDate;
    if (rule.id === "souv-18" || rule.id === "souv-19") {
      date = dateValue(raw[1]);
      if (!date.iso.startsWith(displayedDate.iso + "-")) throw Error(rule.id + ": timeline dates disagree");
    }
    return { input: date.year, output: null, date: { ...date, figures: displayedDate.figures } };
  }
  if (rule.id === "souv-25" || rule.id === "souv-27") {
    const counts = catalogueCounts(text);
    return rule.id === "souv-25" ? { input: counts.services, output: counts.providers }
      : { input: counts.startsIn2026, output: null };
  }
  if (rule.id === "souv-26") {
    const providers = [...text.matchAll(/<h3 class="fr-card__title">\s*([^<]+?)\s*<\/h3>/g)].map((match) => match[1].trim());
    if (new Set(providers).size !== providers.length) throw Error(rule.id + ": duplicate provider");
    return { input: providers.length, output: null };
  }
  if (rule.id === "souv-28") {
    const euros = sourceNumber(raw[0]);
    const { factor, storage_decimals, display_decimals } = cnilRounding;
    // Round directly from integer euros at each precision, avoiding double rounding.
    const roundMillions = (decimals: number) => {
      const units = 10 ** decimals;
      return Math.round(euros / Math.round(1 / (factor * units))) / units;
    };
    const input = roundMillions(storage_decimals);
    const display = roundMillions(display_decimals).toFixed(display_decimals);
    return {
      input,
      output: null,
      figures: [display.replace(".", ",") + " M€ d'amendes en 2025", "€" + display + "M in fines in 2025"],
      roundingObservation: {
        source_text: raw[0] + " euros",
        source_value: euros,
        source_unit: "EUR",
        normalized_value: input,
        conversion: cnilRounding,
      },
    };
  }
  const numbers = raw.map((value, i) => sourceNumber(value) / (rule.scale?.[i] ?? 1));
  if (rule.id === "souv-15") {
    // Sum in tenths of a billion to keep the decimal arithmetic exact.
    const input = numbers.reduce((sum, value) => sum + Math.round(value * 10), 0) / 10;
    const display = input.toFixed(1);
    return {
      input,
      output: null,
      figures: [display.replace(".", ",") + " Md€ annoncés", "€" + display + " billion announced"],
    };
  }
  // For JUPITER the second token is a display rank, not a stored output value.
  const output = rule.id === "souv-01" ? null : numbers[1] ?? null;
  return { input: numbers[0], output, numbers };
}

export function verifyRow(rule: SovereignEvidence, text: string, rows: Rows, rank?: number) {
  const reading = readValues(rule, text);
  const numbers = rank === undefined ? reading.numbers ?? [reading.input, reading.output] : [reading.input, rank];
  const figures = reading.date?.figures ?? reading.figures ?? rule.figures.map((template, index) =>
    template.replace(/\{(\d+)\}/g, (_, slot: string) => {
      const value = numbers[Number(slot)];
      if (value === null || value === undefined || !Number.isFinite(value))
        throw Error(rule.id + ": missing figure value for slot " + slot);
      return new Intl.NumberFormat(locales[index], { maximumFractionDigits: 6 })
        .format(value).replaceAll("\u202f", " ");
    }),
  );
  const mismatches: string[] = [];
  const pair = locales.map((locale, i) => {
    const matches = rows[locale].filter((row) => row.id === rule.id);
    const row = matches[0];
    if (matches.length !== 1 || row.url !== rule.sourceUrl || row.figure !== figures[i])
      throw Error(rule.id + ": " + locale + " editorial identity, source or displayed figure mismatch");
    if (row.valueInput !== reading.input || (row.valueOutput ?? null) !== reading.output) mismatches.push(locale);
    return row;
  });
  if (mismatches.length) throw Error(rule.id + ": " + mismatches.join("/") + " editorial value mismatch");
  return { ...reading, figures, pair };
}

export function replayRule(rule: SovereignEvidence, rows: Rows, source?: string) {
  const bytes = readFixture(rule);
  if (rule.pdf) {
    // The exact layout extract is pinned separately from the original PDF.
    const pdf = specialSource(rule);
    if (source !== undefined && source !== pdf.toString("utf8"))
      throw Error(rule.id + ": PDF source differs from the pinned capture");
    source = regeneratePdf(rule, pdf);
  }
  const text = verifyExtract(rule, bytes, source ?? pinnedSource(rule));
  let rank: number | undefined;
  let supplementaryUrl: string | undefined;
  if (rule.id === aliceRecoqueRank.id) {
    const citation = aliceRecoqueRank;
    const extract = verifyExtract(citation, readFixture(citation), archive(citation.sourceUrl, citation.archive).body);
    rank = sourceNumber(tokens(citation, extract)[0]);
    supplementaryUrl = citation.sourceUrl;
  }
  const reading = verifyRow(rule, text, rows, rank);
  if (supplementaryUrl && reading.pair.some((row) => !("labelCitationUrl" in row) || row.labelCitationUrl !== supplementaryUrl ||
      !row.citationText.includes(supplementaryUrl) ||
      !row.citationMarkdown.includes(`](${supplementaryUrl})`)))
    throw Error(rule.id + ": missing supplementary rank citation");
  return { ...reading, supplementaryUrl };
}

function regeneratePdf(rule: SovereignEvidence, bytes: Buffer): string {
  const executable = Bun.which("pdftotext");
  if (!executable) throw Error(rule.id + ": install poppler-utils to replay archived PDFs");
  const result = Bun.spawnSync([executable, "-layout", "-", "-"], { stdin: bytes, stderr: "pipe" });
  if (result.exitCode !== 0) throw Error(rule.id + ": pdftotext failed");
  return new TextDecoder("utf-8", { fatal: true }).decode(result.stdout);
}

function connector(metric: string, label: [string, string], ids: string[], valueType: "number" | "text"): Connector {
  return {
    dataset, metric, label, valueType, unit: ["", ""], precision: 6, description: label,
    extract(ctx) {
      return evidence.filter((rule) => ids.includes(rule.id)).flatMap((rule) => {
        const source = ctx.read(rule.sourceUrl);
        const reading = replayRule(rule, ctx.rows, source);
        const name: [string, string] = [reading.pair[0].label, reading.pair[1].label];
        const fact = { name, sources: [rule.sourceUrl], related: [rule.id] };
        return [
          { ...fact, key: rule.id, value: reading.date?.iso ?? reading.input },
          ...(reading.output === null ? [] : [{
            ...fact, key: rule.id + ".output", value: reading.output,
            name: [name[0] + " (valeur secondaire)", name[1] + " (secondary value)"] as [string, string],
          }]),
        ];
      });
    },
  };
}

// Prepared for offline replay. Production registration needs the shared
// connector registry and sovereign figure fields in the frozen editorial context.
export const sovereignConnectors = [
  connector("commission.ai_act_timeline", ["Calendrier du règlement IA", "AI Act timeline"],
    ["souv-18", "souv-19", "souv-20", "souv-21"], "text"),
  connector("commission.ai_act_penalties", ["Sanctions du règlement IA", "AI Act penalties"],
    ["souv-22", "souv-23", "souv-24"], "number"),
  connector("anssi.secnumcloud_catalog", ["Catalogue SecNumCloud", "SecNumCloud catalogue"],
    ["souv-25", "souv-27"], "number"),
  connector("anssi.secnumcloud_pending", ["Prestataires en cours de qualification", "Providers undergoing qualification"],
    ["souv-26"], "number"),
  connector("cnil.fines_2025", ["Amendes CNIL en 2025", "CNIL fines in 2025"],
    ["souv-28"], "number"),
];
