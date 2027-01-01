/**
 * Fills the history chapters of the Data Hub from two spreadsheets, one line per
 * point, both languages side by side:
 *
 *   content/data/prix-modeles-ia/history.csv      what an API cost, from which day
 *   content/data/sorties-modeles-ia/history.csv   what came out before 2025
 *
 * To add a point, add its line and run:
 *
 *   bun run data-history:build
 *
 * The charts read their dates, models and counts from the JSON, so no code
 * changes, but for two names nobody can guess. A model seen for the first time in
 * the prices asks for its generation, in `src/lib/data-generations.ts`: the script
 * stops until it has one. A lab seen for the first time asks for its country, in
 * `LABS` below, for a colour in `data.css`, and past the twelfth for a slot in the
 * filters of the timeline (`LABS` in `timeline/Filters.tsx`, then `timeline.css`).
 * `--check` writes nothing and fails when a file is behind its spreadsheet; the
 * test suite does the same.
 *
 * - `id` is for good: a new line takes the next free number (prix-hist-56,
 *   rel-73) and may stand anywhere, the script puts the points in order.
 * - A line of the pricing file that carries the id of a current price (prix-01)
 *   only publishes its day: the one it took effect or, for want of it, the one it was
 *   read at its source, with `true` in `date_is_reading`. The page tells one from the
 *   other. The price must be the one of the page: when that changes, give the old one a
 *   line first.
 * - One exception, behind a flag: `true` in `is_promotional` says that the page sells this
 *   current price below its list price, for a beta or an offer. The line then holds the list
 *   price, which the chart draws, and its `promo_` columns the price of the page. Such a row
 *   never counts as the lowest price of its provider.
 * - A past price whose source gives no day leaves `effective_date` empty: the page
 *   then says that its date is not published, and draws it off the axis.
 * - A price read on an archived page may only have the day of that capture. The
 *   script knows it when the address of the archive holds the same day: the row
 *   is marked, and both notes have to say it.
 * - The latest model of a provider is the last one released, on the day the releases page
 *   gives in a row or in a sentence (`src/lib/data-releases.ts`) or, for want of it, on its
 *   first `effective_date`. For want of both, the day of its reading or of its capture
 *   ranks it, and does nothing else: the page still calls that day what it is.
 * - `model_en` is for a name that holds French words. `label_fr` and `label_en`
 *   replace the usual sentence of a price.
 *
 * Only the points, the counts and the list of sources are written: the question
 * and the description of a chapter live in the JSON, like the rest of the page.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { capture, captureOf, longDate, noDay, price } from "../src/lib/data-format";
import { archiveFields } from "../src/lib/data-archive";
import { generationOf } from "../src/lib/data-generations";

const SITE = "https://www.thevibecompany.co";
const LOCALES = ["fr", "en"] as const;
type Locale = (typeof LOCALES)[number];
type Line = Record<string, string>;
type Row = { id: string; url: string; kind: string } & Record<string, unknown>;
type File = {
  slug: string;
  verifiedBadge: string;
  statsCount: number;
  sourcesCount: number;
  methodology: { sources: string[] };
  chapters: { id: string; stats: Row[]; anchors?: Anchor[] }[];
};
/** A current price and its day: the one it took effect or, for a capture, the one it was read. */
type Anchor = {
  id: string;
  effectiveDate: string;
  dateIsCapture: boolean;
  /** The row of the page holds a promotional price: this is its list price. */
  isPromotional?: true;
  listInput?: number;
  listOutput?: number;
};

/** Lines of a CSV file, by the names of its header. */
export function parseCsv(text: string): Line[] {
  const cells = [...text.matchAll(/(?:"((?:[^"]|"")*)"|([^,\r\n]*))(,|\r?\n|$)/g)];
  const rows: string[][] = [[]];
  for (const [, quoted, plain, end] of cells) {
    rows.at(-1)!.push(quoted?.replaceAll('""', '"') ?? plain);
    if (end !== ",") rows.push([]);
  }
  const [head, ...lines] = rows.filter((row) => row.length > 1);
  return lines.map((line, i) => {
    if (line.length !== head.length)
      throw new Error(`Line ${i + 2}: ${line.length} cells for ${head.length} columns`);
    return Object.fromEntries(head.map((name, at) => [name, line[at]]));
  });
}

/** The day in words, once sure that the calendar has it: February 31 would become March 3. */
function spelled(iso: string, fr: boolean) {
  const day = new Date(iso);
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== iso)
    throw new Error(`Not a day: ${iso}`);
  return longDate(iso, fr);
}

/** The day an archive kept a page, held by its address: archive.ph/2023.09.04-130721/... */
const captureDay = (url: string) =>
  /^https:\/\/(?:archive\.ph|arquivo\.pt\/wayback)\/(\d{4})\.?(\d\d)\.?(\d\d)/
    .exec(url)
    ?.slice(1)
    .join("-");

/** What both kinds of points share: names, texts, source and citations. */
function written(line: Line, fr: boolean, page: string) {
  const own = (field: string) => {
    const text = line[`${field}_${fr ? "fr" : "en"}`];
    return text || undefined;
  };
  const checked = spelled(line.checked_at, fr);
  const note = own("note");
  if (!note) throw new Error(`${line.id}: no note in ${fr ? "French" : "English"}`);
  return {
    model: (!fr && line.model_en) || line.model,
    label: own("label"),
    note,
    source: line.source,
    checkedAt: line.checked_at,
    url: line.source_url,
    citation: (what: string) =>
      fr
        ? `${what} (${line.source}, relevé du ${checked}). Source : ${line.source_url} via The Vibe Company, ${page}`
        : `${what} (${line.source}, verified ${checked}). Source: ${line.source_url} via The Vibe Company, ${page}`,
    markdown: (what: string) => `[${what}](${page}) (${line.source}, ${checked})`,
  };
}

/** Optional columns beside source_url. Older spreadsheets have no archive fields. */
function archive(line: Line, kind: string) {
  if (line.archived_source && !["true", "false"].includes(line.archived_source))
    throw new Error(`${line.id}: invalid archived_source`);
  return archiveFields({
    archive_url: line.archive_url,
    archived_at: line.archived_at,
    archived_source: line.archived_source === "true",
  }, kind);
}

function pricePoint(line: Line, fr: boolean, page: string): Row {
  if (line.currency !== "USD") throw new Error(`${line.id}: ${line.currency}, never converted`);
  const { model, label, note, source, checkedAt, url, citation, markdown } = written(line, fr, page);
  const [input, output] = [Number(line.input_usd_per_1m), Number(line.output_usd_per_1m)];
  const [a, b] = [input, output].map((v) =>
    price(v, fr, { currency: "USD", max: 3 }).replaceAll("\u00a0", " "),
  );
  const day = line.effective_date && spelled(line.effective_date, fr);
  const captured = Boolean(day) && captureDay(url) === line.effective_date;
  if (captured && !note.includes(capture(fr)))
    throw new Error(`${line.id}: its day is the one of a capture, and the note must say ${capture(fr)}`);
  const quoted = (date: string) => (captured ? captureOf(date, fr) : date || noDay(fr));
  // A day stands inside the sentence, its absence at the end.
  const [on, without] = day ? [fr ? ` au ${day}` : ` on ${day}`, ""] : ["", `, ${noDay(fr)}`];
  const figure = fr
    ? `${a} en entrée / ${b} en sortie par million de tokens`
    : `${a} input / ${b} output per million tokens`;
  return {
    id: line.id,
    provider: line.provider,
    model,
    kind: "api-history",
    effectiveDate: line.effective_date || null,
    ...(captured && { dateIsCapture: true }),
    figure,
    valueInput: input,
    valueOutput: output,
    unit: "USD / 1M tokens",
    label:
      label ??
      (fr
        ? `Prix API ${/^[aeiou]/i.test(model) ? "d'" : "de "}${model}${on}, par million de tokens${without}`
        : `API pricing for ${model}${on}, per million tokens${without}`),
    note,
    source,
    year: line.effective_date.slice(0, 4) || null,
    checkedAt,
    sample: fr ? "sans objet (tarif public)" : "not applicable (public rate)",
    country: "international (USD)",
    url,
    ...archive(line, "api-history"),
    citationText: citation(`${model} (${quoted(day)})${fr ? " : " : ": "}${figure}`),
    citationMarkdown: markdown(
      fr
        ? `${model} (${quoted(line.effective_date)}) : ${a} / ${b} par 1M tokens`
        : `${model} (${quoted(line.effective_date)}): ${a} / ${b} per 1M tokens`,
    ),
  };
}

const HOMES: Record<string, [fr: string, en: string]> = {
  "États-Unis": ["États-Unis / international", "United States / international"],
  France: ["France / Europe", "France / Europe"],
  Chine: ["Chine / international", "China / international"],
};
/** Where each lab is from, never guessed. */
const LABS: Record<string, keyof typeof HOMES> = {
  OpenAI: "États-Unis",
  Anthropic: "États-Unis",
  Google: "États-Unis",
  "Google DeepMind": "États-Unis",
  Meta: "États-Unis",
  xAI: "États-Unis",
  "Mistral AI": "France",
  DeepSeek: "Chine",
  "Alibaba Qwen": "Chine",
  "Moonshot AI": "Chine",
  "Z.ai": "Chine",
};

function release(line: Line, fr: boolean, page: string): Row {
  const { model, label, note, source, checkedAt, url, citation, markdown } = written(line, fr, page);
  if (!label) throw new Error(`${line.id}: no label in ${fr ? "French" : "English"}`);
  if (!["open-weight", "ferme"].includes(line.type)) throw new Error(`${line.id}: ${line.type}`);
  const home = HOMES[LABS[line.provider]];
  if (!home) throw new Error(`${line.id}: add ${line.provider} to LABS, with its country`);
  const day = spelled(line.date, fr);
  const colon = fr ? " : " : ": ";
  return {
    id: line.id,
    provider: line.provider,
    model,
    kind: "release",
    openWeights: line.type === "open-weight",
    figure: day,
    valueInput: Number(line.date.replaceAll("-", "")),
    valueOutput: null,
    unit: fr ? "date de sortie" : "release date",
    label,
    note,
    source,
    year: line.date.slice(0, 4),
    checkedAt,
    sample: fr ? "annonce officielle" : "official announcement",
    country: home[fr ? 0 : 1],
    url,
    ...archive(line, "release"),
    citationText: citation(label + colon + day),
    citationMarkdown: markdown(model + colon + day),
  };
}

type Filled = { chapter: string; stats: Row[]; anchors?: Anchor[] };

/** By provider, in the order the file names them, then by day: first those without one. */
function prices(lines: Line[], file: File, fr: boolean): Filled[] {
  const names = [...new Set(lines.map((line) => line.provider))];
  const sorted = lines.toSorted(
    (a, b) =>
      names.indexOf(a.provider) - names.indexOf(b.provider) ||
      a.effective_date.localeCompare(b.effective_date),
  );
  const current = new Map(
    file.chapters.flatMap((c) => c.stats).filter((s) => s.kind === "api").map((s) => [s.id, s]),
  );
  const isCurrent = (line: Line) => !line.id.startsWith("prix-hist-");
  // The chart draws a line through the generations: every model needs its own.
  for (const { provider, model, model_en } of lines)
    for (const name of [model, model_en || model]) generationOf(provider, name);
  // A past price has the day it took effect, the one of an archived page, or none.
  for (const line of lines)
    if (line.date_is_reading && !(line.date_is_reading === "true" && isCurrent(line)))
      throw new Error(`${line.id}: date_is_reading is true on a current price, or else empty`);
  for (const line of lines) {
    const promo = [line.promo_input_usd_per_1m, line.promo_output_usd_per_1m];
    const both = [line.input_usd_per_1m, line.output_usd_per_1m, ...promo];
    const right = line.is_promotional
      ? line.is_promotional === "true" && isCurrent(line) && both.every((v) => Number(v) > 0)
      : !promo.some(Boolean);
    if (!right)
      throw new Error(`${line.id}: is_promotional is true on a current price that gives its list and promo prices, or else all are empty`);
  }
  for (const line of sorted.filter(isCurrent)) {
    const row = current.get(line.id);
    // The page holds the price of the line or, under the flag alone, its promotional one.
    const [input, output] = line.is_promotional
      ? [line.promo_input_usd_per_1m, line.promo_output_usd_per_1m]
      : [line.input_usd_per_1m, line.output_usd_per_1m];
    const same =
      row?.valueInput === Number(input) &&
      row.valueOutput === Number(output) &&
      row.provider === line.provider;
    if (!same)
      throw new Error(
        `${line.id}: the page no longer holds ${input} / ${output}. ` +
          "Give this price a prix-hist line, and the current one its new day.",
      );
    const proof = archive(line, "api");
    if (proof.archive_url && (row.url !== line.source_url ||
        row.archive_url !== proof.archive_url || row.archived_at !== proof.archived_at))
      throw new Error(`${line.id}: current price and spreadsheet archives disagree`);
    if (!line.effective_date) throw new Error(`${line.id}: this line only gives a day, and has none`);
  }
  return [
    {
      chapter: "historique-prix-api",
      anchors: sorted
        .filter(isCurrent)
        .map((line) => ({
          id: line.id,
          effectiveDate: line.effective_date,
          dateIsCapture: line.date_is_reading === "true",
          ...(line.is_promotional && {
            isPromotional: true,
            listInput: Number(line.input_usd_per_1m),
            listOutput: Number(line.output_usd_per_1m),
          }),
        })),
      stats: sorted
        .filter((line) => !isCurrent(line))
        .map((line) => pricePoint(line, fr, SITE + file.slug)),
    },
  ];
}

/** Oldest first, in the chapter each line names. */
function releases(lines: Line[], file: File, fr: boolean): Filled[] {
  const sorted = lines.toSorted((a, b) => a.date.localeCompare(b.date));
  return [...new Set(sorted.map((line) => line.chapter))].map((chapter) => ({
    chapter,
    stats: sorted
      .filter((line) => line.chapter === chapter)
      .map((line) => release(line, fr, SITE + file.slug)),
  }));
}

const FILL = { "prix-modeles-ia": prices, "sorties-modeles-ia": releases };
export const HISTORIES = Object.keys(FILL) as (keyof typeof FILL)[];

/** Rewrites one value of a formatted file, found by its key, and nothing else. */
function put(json: string, key: string, value: unknown, after = "") {
  const from = after ? json.indexOf(after) : 0;
  if (from < 0) throw new Error(`Nowhere: ${after}`);
  const old = new RegExp(`(\\n( *)"${key}": )(?:\\[\\]|\\[\\n[\\s\\S]*?\\n\\2\\]|[^\\n]*?)(?=,?\\n)`);
  const rest = json.slice(from);
  if (!old.test(rest)) throw new Error(`No ${key} after ${after || "the start"}`);
  return (
    json.slice(0, from) +
    rest.replace(
      old,
      (_, head: string, indent: string) =>
        head + JSON.stringify(value, null, 2).replaceAll("\n", "\n" + indent),
    )
  );
}

/** One JSON file with the points of its spreadsheet. The rest keeps every byte. */
export function build(key: (typeof HISTORIES)[number], locale: Locale, csv: string, json: string) {
  const file: File = JSON.parse(json);
  const filled = FILL[key](parseCsv(csv), file, locale === "fr");
  const wanted = structuredClone(file);
  for (const { chapter, stats, anchors } of filled) {
    const own = wanted.chapters.find((c) => c.id === chapter);
    if (!own) throw new Error(`${key}/${locale}.json has no chapter ${chapter}`);
    own.stats = stats;
    if (anchors) own.anchors = anchors;
  }
  const rows = wanted.chapters.flatMap((c) => c.stats);
  const twice = rows.find((row, i) => rows.findIndex(({ id }) => id === row.id) !== i);
  if (twice) throw new Error(`${twice.id} is used twice`);
  // An address with and without its last slash is one page.
  wanted.methodology.sources = [...new Set(rows.map((row) => row.url))]
    .sort()
    .filter((url, _, all) => !(url.endsWith("/") && all.includes(url.slice(0, -1))));
  wanted.statsCount = rows.length;
  wanted.sourcesCount = wanted.methodology.sources.length;
  wanted.verifiedBadge = file.verifiedBadge
    .replace(/\d+(?= (?:jalons|milestones))/, String(wanted.statsCount))
    .replace(/\d+(?= (?:pages officielles|official pages|sources primaires|primary sources))/, String(wanted.sourcesCount));

  let text = json;
  for (const { chapter, stats, anchors } of filled) {
    if (anchors) text = put(text, "anchors", anchors, `"id": "${chapter}"`);
    text = put(text, "stats", stats, `"id": "${chapter}"`);
  }
  text = put(text, "sources", wanted.methodology.sources, '"methodology"');
  for (const field of ["statsCount", "sourcesCount", "verifiedBadge"] as const)
    text = put(text, field, wanted[field]);
  if (!isDeepStrictEqual(JSON.parse(text), wanted))
    throw new Error(`${key}/${locale}.json: more than the history would change`);
  return text;
}

if (import.meta.main) {
  const check = process.argv.includes("--check");
  let behind = 0;
  for (const key of HISTORIES)
    for (const locale of LOCALES) {
      const folder = new URL(`../content/data/${key}/`, import.meta.url);
      const path = new URL(`${locale}.json`, folder);
      const json = readFileSync(path, "utf8");
      const next = build(key, locale, readFileSync(new URL("history.csv", folder), "utf8"), json);
      const { statsCount, sourcesCount } = JSON.parse(next) as File;
      const state = next === json ? "up to date" : check ? "behind its spreadsheet" : "written";
      if (check && next !== json) behind++;
      else if (next !== json) writeFileSync(path, next);
      console.log(`${key}/${locale}.json: ${state}, ${statsCount} figures, ${sourcesCount} sources`);
    }
  if (behind) {
    console.error("Run: bun run data-history:build");
    process.exit(1);
  }
}
