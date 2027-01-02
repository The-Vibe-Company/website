/**
 * Keeps the dates, counts and model names of the Data Hub texts tied to their rows.
 *
 *   bun run data:freshness-check
 *
 * It reads the title, meta description, introduction, badge, FAQ, method points, chapter
 * questions and descriptions, row notes and the anchors of the links to each page as `content/data` holds them, tokens included (see `src/lib/data-live.ts`), and fails when:
 *
 * - a title, a meta, an introduction or a badge has a year, a month or a count typed in;
 * - a FAQ gives a date, a year or a part of a year that no row of its page holds, or has
 *   typed in a day of reading or, in a question, a month: even right today, it would be
 *   wrong after the next refresh;
 * - a method point, a chapter question or description, or an anchor does the same, or a
 *   note has typed in a day of reading. Its other dates are facts of its own row;
 * - on a page about the present state, a note has typed in the part of the year of the last
 *   reading, or the one before it ("fin 2026"). An older one is a fact of its row;
 * - a title or a meta gives another year than the one its `titleYearSource` names (the last
 *   reading, the last release, the last study), but for the month of an update;
 * - on a page of studies, a row that speaks of a projection or of a year still to come does
 *   not say whether it is a `forecast`, or the two languages do not date or mark it alike;
 * - a note says its row has the highest score, and another one of its kind is above;
 * - a FAQ that has a token gives a figure its rows no longer hold. The rows are those its
 *   tokens name, so that a new day of reading never stands beside an old price;
 * - one of these texts names a model that no current row of its page knows, or the texts
 *   of the release calendar that announce the last release name one themselves;
 * - chapter E of the release calendar (its closed models) does not open on its last release,
 *   or its sentence gives another first or last day, or the title of its plate another number
 *   of releases or other months;
 * - a FAQ that ranks models no longer has the ones the rows put first;
 * - once its tokens are replaced, a title is over 60 characters;
 * - the image of a social card was drawn with another count, figure or text than the data now
 *   gives, or is not the one that was recorded (see `scripts/data-og-record.ts`);
 * - the social card of the release calendar, in its image or in one of its two alt texts, shows
 *   another release than the last one of its rows.
 *
 * It also warns, without failing, when the last reading of a page, or an observation that
 * has no row, is more than 31 days old. Days are compared in UTC. The test suite runs the
 * same checks: `src/lib/data-freshness.test.ts`.
 */
import { readFileSync } from "node:fs";
import type { Metadata } from "next";
import { Children, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MOMENTS } from "../src/components/data/moments";
import { STORIES } from "../src/components/data/stories";
import { calendarDate, FULL_MONTHS, longDate, monthNames } from "../src/lib/data-format";
import { dataMetadata, DATASETS, type Dataset, type Stat } from "../src/lib/data-hub";
import { daysBetween, launches, releasesOf, titleYear } from "../src/lib/data-live";
import { reader } from "../src/lib/data-reader";
import { lastRead } from "../src/lib/data-viz";
import { DATA_HUBS } from "../src/lib/site";
import { recorded, staleCards } from "./data-og-record";

export const TITLE_MAX = 60;
export const STALE_AFTER = 31;
const LOCALES = ["fr", "en"] as const;
type Locale = (typeof LOCALES)[number];
const CALENDAR = "sorties-modeles-ia";

/** Years that belong to a name or to the scope of a study: they do not follow the readings. */
const SCOPES = /France 2030|Gartner 2026-2027/g;

/**
 * What was seen on a page that no row quotes, and the day it was seen. Nothing in the data
 * can date these again: look at the page, then change the day here and in both languages.
 */
export const OBSERVED: { page: string; about: string; seen: string; texts: Record<Locale, string> }[] = [
  {
    page: "coding-agents",
    about: "cursor.com/pricing and windsurf.com/pricing redirect elsewhere",
    seen: "2027-01-01",
    texts: { fr: "Le 1er janvier 2027, cursor.com/pricing", en: "On January 1, 2027, cursor.com/pricing" },
  },
  {
    page: "modeles-open-weight",
    about: "Artificial Analysis lists N/A for Gemma 4 and Llama 4 Maverick",
    seen: "2027-01-01",
    texts: { fr: "Au 1er janvier 2027, leurs fiches", en: "As of January 1, 2027, their Artificial Analysis" },
  },
];

/** The months in full, then as short as a date may write them. */
const MONTHS = {
  fr: [...FULL_MONTHS.fr, ...monthNames(true)],
  en: [...FULL_MONTHS.en, ...monthNames(false), ...monthNames(false).map((name) => name + "."), "Sept", "Sept."],
};
const monthIn = (name: string, locale: Locale) =>
  /^sept/i.test(name) ? 8 : MONTHS[locale].findIndex((one) => one.toLowerCase() === name.toLowerCase()) % 12;
const either = (locale: Locale) =>
  MONTHS[locale].toSorted((a, b) => b.length - a.length).map((name) => name.replace(".", "\\.")).join("|");
const DATE = {
  fr: new RegExp(String.raw`(?:\b(\d{1,2})(?:er)?\s+)?(?<!\p{L})(${either("fr")})(?!\p{L})(?:\s+(\d{4}))?`, "giu"),
  en: new RegExp(String.raw`(?<!\p{L})(${either("en")})(?!\p{L})(?:\s+(\d{1,2})(?!\d))?(?:,?\s+(\d{4}))?`, "gu"),
};
/** What comes just before the day of a reading. */
const READING = {
  fr: /(?:(?:vérifi|relev|consult|rouvert|ouvert|observ)\S*\s+(?:entre\s+)?(?:les?|au|en)(?:\s+\d{1,2}(?:er)?(?:,|\s+et|\s+ou)(?:\s+le)?)*|(?<!jusqu['’])\bau)\s*$/i,
  en: /(?:(?:checked|read|verified|reopened|observed)(?:\s+(?:on|between|in))?|\bas of)\s*$/i,
};
const SEASON = /\b(?:début|mi|fin|early|mid|late|the end of)[ -]20\d\d\b/gi;
/** Which third of its year a part of a year is: "fin 2026" is the last one. */
const third = (season: string) => (/^(?:début|early)/i.test(season) ? 0 : /^mi/i.test(season) ? 1 : 2);
/** Parts of a year counted one after the other, to tell how far apart two are. */
const seasonAt = (season: string) => Number(season.slice(-4)) * 3 + third(season);
const YEAR = /(?<![\d/])(?:19|20)\d\d(?![\d/])/g;
const COUNT =
  /(?<![\d.,])\d+ (?:(?:AI|verified|official|public|primary|paired|source) )?(?:chiffres|statistiques|données|sources?|pages|jalons|scores|modèles|prix|figures|statistics|milestones|data points|models|prices)\b/gi;
const MODEL =
  /\b(?:Claude|GPT|Grok|Gemini|Gemma|Llama|Mistral|Mixtral|Kimi|GLM|DeepSeek|Qwen|Muse|MiniMax|PaLM)(?:[ -][A-Z][a-z]+)*[ -]?[A-Z]?\d{1,2}(?:\.\d+)*o?(?![\d.]*\d)(?:[ -][A-Z][a-z]+)*|\bgpt-(?:oss-)?\d[\w.-]*/g;

type Day = { text: string; day?: number; month: number; year?: string; reading: boolean };
function datesIn(text: string, locale: Locale): Day[] {
  return [...text.matchAll(DATE[locale])].flatMap((match) => {
    const [day, name, year] = locale === "fr" ? match.slice(1) : [match[2], match[1], match[3]];
    if (!day && !year) return [];
    return {
      text: match[0].trim(),
      ...(day && { day: Number(day) }),
      month: monthIn(name, locale),
      year,
      reading: READING[locale].test(text.slice(0, match.index)),
    };
  });
}

const words = (text: string) => ` ${text.toLowerCase().replace(/[^\p{L}\d.]+/gu, " ").replace(/\.(?= |$)/g, "")} `;
const rowsOf = (data: Dataset) => data.chapters.flatMap<Stat>(({ stats }) => stats);
/** What rows say, apart from the days they were read. */
const told = (rows: Stat[]) =>
  rows.map((row) => [row.model, row.figure, row.label, row.note, row.sample, row.year].join(" ; ")).join(" ; ");

/** The file of a page, with its tokens. */
export const template = (id: string, locale: Locale): Dataset =>
  JSON.parse(readFileSync(new URL(`../content/data/${id}/${locale}.json`, import.meta.url), "utf8"));

const CITED = /\{(?:days?|from):([^{}]*)\}/g;
/** Not the digits of a name, as in H100. */
const NUMBER = {
  fr: /(?<![\p{L}\d.,])\d+(?: \d{3})*(?:,\d+)?/gu,
  en: /(?<![\p{L}\d.,])\d+(?:,\d{3})*(?:\.\d+)?/gu,
};
/** Versions and names that hold digits without being figures. */
const NAMED = /\bv\d[\d.]*|\b(?:Terminal-Bench|ARC-AGI)[- ]\d[\d.]*|\b3:1\b|(?<=\d)x\b/g;
function figures(text: string, locale: Locale) {
  const plain = text.replace(/\{[^{}]*\}/g, "·").replace(/\u00a0/g, " ").replace(NAMED, "·").replace(MODEL, "·").replace(DATE[locale], "·");
  return (plain.match(NUMBER[locale]) ?? []).map((written) => ({
    written,
    value: Number(locale === "fr" ? written.replaceAll(" ", "").replace(",", ".") : written.replaceAll(",", "")),
  }));
}

/** The rows the tokens of an answer name, each with the language of its file. */
const citedRows = (a: string, id: string, locale: Locale, file: Dataset) =>
  [...a.matchAll(CITED)].flatMap(([, ids]) =>
    ids.split(",").flatMap((name) => {
      const [, other, own] = /^(?:(fr|en)\/)?(.+)$/.exec(name.trim())!;
      const from = (other ?? locale) as Locale;
      const row = rowsOf(from === locale ? file : template(id, from)).find((one) => one.id === own);
      return row ? [{ row, from }] : [];
    }),
  );

/**
 * Where an answer with a token, in it or in its question, and the rows it names part ways: a
 * figure none of them holds, or the price or score of one that the answer does not give. The
 * second one counts when two rows share a number, and only one of them moves.
 */
function parted(q: string, a: string, id: string, locale: Locale, file: Dataset): string[] {
  if (!/\{/.test(q + a)) return [];
  const cited = citedRows(a, id, locale, file);
  const held = new Set(
    cited.flatMap(({ row, from }) => [
      ...[row.valueInput, row.valueOutput],
      ...("blendedPrice" in row ? [row.blendedPrice, row.intelligenceIndex] : []),
      // The note of a discount quotes the full price, which has a row of its own.
      ...figures([row.figure, row.label, row.kind === "batch" ? "" : row.note].join(" ; "), from).map(({ value }) => value),
    ]),
  );
  const given = figures(a, locale);
  const said = new Set<number | null>(given.map(({ value }) => value));
  return [
    ...given
      .filter(({ value }) => !held.has(value))
      .map(({ written }) => `"${written}" is in none of the rows its tokens name`),
    ...cited.flatMap(({ row, from }) => {
      const main = "blendedPrice" in row ? row.blendedPrice : row.valueInput;
      // As the row shows it, which may be rounded: 71.2% for 71.21, 2.8T for 2800.
      const shown = figures(row.figure, from)[0]?.value ?? main;
      // The rows of the hardware chapter hold a count of GPUs, which the answer writes out.
      return main === null || row.kind === "hardware" || said.has(main) || said.has(shown) ? [] : [`${row.id} is now ${main}, which it does not give`];
    }),
  ];
}

/** What is typed in a file and should come from its rows. */
export function hardCoded(id: string, locale: Locale, file: Dataset): string[] {
  const found: string[] = [];
  const rows = told(rowsOf(file));
  const current = rowsOf(file).filter(({ kind }) => kind !== "api-history");
  /** A row may hold several names in one: "DeepSeek-V4.1-Flash, V4-Pro et R1". */
  const known = (model: string) =>
    current.some(
      (row) =>
        words(told([row])).includes(words(model)) ||
        words(model).trim().split(" ").every((word) => words(row.model).includes(` ${word} `)),
    );
  const facts = [
    ...datesIn([rows, ...rowsOf(file).map(({ source }) => source)].join(" ; "), locale).filter(({ reading }) => !reading),
    // The day a price took effect is a fact too, which a row may hold as an ISO date alone.
    ...rowsOf(file).flatMap(({ effectiveDate }) => {
      const [year, month, day] = effectiveDate?.split("-") ?? [];
      return year ? [{ day: Number(day), month: Number(month) - 1, year }] : [];
    }),
  ];
  const years = new Set(rows.match(YEAR));
  const seasons = new Set(rows.match(SEASON)?.map(words));
  const plain = (text: string) => text.replace(/\{[^{}]*\}/g, "·").replace(SCOPES, "·");

  /** `near`: the answer to a question, whose dates may explain the part of a year it gives. */
  const check = (field: string, raw: string, fixed: boolean, near = "") => {
    const close = datesIn(plain(near), locale);
    let text = plain(raw);
    for (const { page, texts } of OBSERVED) if (page === id) text = text.replace(texts[locale], "·");
    const fail = (what: string, why: string) =>
      found.push(`${id}/${locale}.json, ${field}: "${what}" ${why}`);

    for (const iso of text.match(/\b\d{4}-\d{2}-\d{2}\b|\b\d{2}\/\d{2}\/\d{4}\b/g) ?? [])
      if (!fixed || !rows.includes(iso)) fail(iso, "is typed in");
    const dates = datesIn(text, locale);
    for (const date of dates) {
      if (!fixed) fail(date.text, "is typed in, use a token");
      else if (!date.day && field.endsWith("question")) fail(date.text, "is typed in, use {month}");
      else if (date.reading) fail(date.text, "is a day of reading, use {days:…} or {day:…} with its rows");
      else if (
        !facts.some(
          (fact) =>
            fact.month === date.month &&
            (!date.day || fact.day === date.day) &&
            (!date.year || fact.year === date.year),
        )
      )
        fail(date.text, "is in no row of the page");
    }
    for (const season of text.match(SEASON) ?? [])
      if (
        !fixed ||
        (!(field.endsWith("question") ? words(near).includes(words(season)) : seasons.has(words(season))) &&
          !close.some(({ month, year }) => year === season.slice(-4) && Math.floor(month / 4) === third(season)))
      )
        fail(season, fixed ? "is in no row of the page" : "is typed in, use {season}");
    // The year of a date or of a part of a year has just been checked with it.
    const rest = dates.reduce((left, date) => left.replace(date.text, "·"), text).replace(SEASON, "·");
    for (const year of rest.match(YEAR) ?? [])
      if (!fixed) fail(year, "is typed in, use a token");
      else if (!years.has(year)) fail(year, "is in no row of the page");
      // "… in 2026?" holds as long as the answer is about that year.
      else if (field.endsWith("question") && !near.includes(year)) fail(year, "is not in the answer, use {year}");
    if (!fixed) for (const count of text.match(COUNT) ?? []) fail(count, "is typed in, use {count} or {sources}");
    // A method point names what was left out, which no row holds: that list is in rejected.md.
    if (field.startsWith("method") && text.includes("rejected.md")) return;
    for (const model of text.match(MODEL) ?? []) {
      if (id === CALENDAR && (!fixed || field.startsWith("faq 1 "))) fail(model, "is typed in, use {latest} or {after:…}");
      // The question of a chapter on past prices names a model of its history.
      else if (field.startsWith("heading") && words(rows).includes(words(model))) continue;
      else if (!known(model)) fail(model, "is a model no current row of the page knows");
    }
  };
  for (const field of ["title", "seoTitle", "seoDescription", "intro", "verifiedBadge"] as const)
    check(field, file[field], false);
  file.faq.forEach(({ q, a }, i) => {
    check(`faq ${i + 1} question`, q, true, a);
    check(`faq ${i + 1} answer`, a, true);
    for (const gap of parted(q, a, id, locale, file)) found.push(`${id}/${locale}.json, faq ${i + 1} answer: ${gap}`);
  });
  file.methodology.points.forEach((point, i) => check(`method point ${i + 1}`, point, true));
  const [year, month] = lastRead(rowsOf(file)).split("-").map(Number);
  const now = year * 3 + Math.floor((month - 1) / 4);
  for (const { id: chapter, question, description, stats } of file.chapters) {
    check(`heading of ${chapter}`, question, true);
    check(`description of ${chapter}`, description, true);
    for (const { id: row, note } of stats) {
      if (file.titleYearSource === "reading")
        for (const season of plain(note).match(SEASON) ?? [])
          if ([0, 1].includes(now - seasonAt(season)))
            found.push(`${id}/${locale}.json, note of ${row}: "${season}" is typed in, use {season}, or the month of a past event`);
      for (const { text, reading } of datesIn(plain(note), locale))
        if (reading) found.push(`${id}/${locale}.json, note of ${row}: "${text}" is a day of reading, use {days:…} or {day:…} with its rows`);
    }
  }
  file.internalLinks.toThisPage.forEach(({ anchor }, i) => check(`anchor ${i + 1}`, anchor, true));
  return [...new Set(found)];
}

/** The models a FAQ has to name, the first one leading, worked out from the rows. */
const RANKED: { page: string; faq: number; of: (data: Dataset) => Stat[] }[] = [
  { page: "benchmarks-modeles-ia", faq: 1, of: (data) => highest(data.chapters[0].stats).slice(0, 3) },
  {
    page: "coding-agents",
    faq: 4,
    of: (data) => highest(rowsOf(data).filter(({ url }) => url.includes("tbench.ai"))).slice(0, 3),
  },
  { page: "modeles-open-weight", faq: 1, of: (data) => highest(rowsOf(data).filter(({ kind }) => kind === "index")).slice(0, 4) },
  { page: "prix-intelligence-ia", faq: 1, of: (data) => data.chapters[0].stats.toReversed() },
  {
    page: "prix-modeles-ia",
    faq: 5,
    of: (data) => {
      const api = rowsOf(data).filter(({ kind }) => kind === "api");
      const cost = ({ valueInput, valueOutput }: Stat) => valueInput! + valueOutput!;
      const least = Math.min(...api.map(cost));
      return api.filter((row) => cost(row) === least);
    },
  },
];
const highest = (rows: Stat[]) => rows.toSorted((a, b) => b.valueInput! - a.valueInput!);

/** "Updated January 2027", "mis à jour en janvier 2027": the day of a reading, whatever the page is about. */
const UPDATE = {
  fr: new RegExp(String.raw`mise?s? à jour (?:en|le)(?: \d{1,2}(?:er)?)? (?:${either("fr")}) \d{4}`, "giu"),
  en: new RegExp(String.raw`updated (?:in |on )?(?:${either("en")})(?: \d{1,2},)? \d{4}`, "giu"),
};

/** The years of a title and a meta, against the one the page takes from its `titleYearSource`. */
function years(id: string, locale: Locale, data: Dataset): string[] {
  const where = `${id}/${locale}.json`;
  const year = titleYear(data);
  if (!year) return [`${where}: no year for the titleYearSource "${data.titleYearSource}"`];
  const first = data.titleYearSource === "release" ? releasesOf(data).at(-1)!.day.slice(0, 4) : year;
  return (["title", "seoTitle", "seoDescription"] as const).flatMap((field) =>
    (data[field].replace(SCOPES, "·").replace(UPDATE[locale], "·").match(YEAR) ?? [])
      .filter((one) => one !== year && one !== first)
      .map((one) => `${where}, ${field}: "${one}" is not ${year}, the year of its last ${data.titleYearSource}`),
  );
}

/** What says that a row may be about what has not happened yet. */
const AHEAD =
  /(?<!\p{L})(?:prévisions?|prévue?s?|projections?|extrapolations?|projetée?s?|attendue?s?|forecasts?|projected|expected|will)(?!\p{L})/iu;

/** On a page of studies, the rows that would set its year wrongly, or not in both languages. */
export function misdated(id: string, files: Record<Locale, Dataset>): string[] {
  if (files.fr.titleYearSource !== files.en.titleYearSource) return [`${id}: not the same titleYearSource in both languages`];
  if (files.fr.titleYearSource !== "study") return [];
  const other = new Map(rowsOf(files.en).map((row) => [row.id, row]));
  return [
    ...rowsOf(files.fr).flatMap((row) => {
      const twin = other.get(row.id);
      return twin?.year === row.year && Boolean(twin?.forecast) === Boolean(row.forecast)
        ? []
        : [`${id}, ${row.id}: not the same year or forecast in both languages`];
    }),
    ...LOCALES.flatMap((locale) =>
      rowsOf(files[locale]).flatMap((row) => {
        const where = `${id}/${locale}.json, ${row.id}`;
        if (!row.year) return [`${where}: a figure of a study needs its year`];
        if (row.year > row.checkedAt.slice(0, 4)) return [`${where}: its year, ${row.year}, is after its reading`];
        // The mark is a decision: `false` is for what was observed beside a target, as money spent.
        if (row.forecast !== undefined) return [];
        const ahead = [row.figure, row.label, row.sample].join(" ; ").replace(SCOPES, "·");
        const later = ahead.match(YEAR)?.some((one) => one > row.checkedAt.slice(0, 4));
        const late = datesIn(row.figure, locale).some(
          ({ day = 1, month, year }) =>
            year && [year, String(month + 1).padStart(2, "0"), String(day).padStart(2, "0")].join("-") > row.checkedAt,
        );
        return late || later || AHEAD.test(ahead)
          ? [`${where}: speaks of what is to come, say "forecast": true, or false if its figure was observed`]
          : [];
      }),
    ),
  ];
}

/** The release calendar's chapter of closed models, plate E, by its French id. */
const CLOSED = "frontiere-2026";

type Plate = { plate?: string; title?: ReactNode; lede?: ReactNode; children?: ReactNode };

/** The plate of this letter, its title and its sentence, somewhere in what a chapter draws. */
export function plateOf(letter: string, node: ReactNode): Plate | undefined {
  for (const child of Children.toArray(node)) {
    if (!isValidElement<Plate>(child)) continue;
    const found = child.props.plate === letter ? child.props : plateOf(letter, child.props.children);
    if (found) return found;
  }
}

/**
 * What chapter E shows of its releases: the row and the day it opens on, the title of its
 * plate and its sentence. Read from what the page draws, so that an id typed in is caught.
 */
export function chapterE(data: Dataset) {
  const r = reader(data);
  const { id, number, after } = MOMENTS[CALENDAR](r)[CLOSED];
  const { body } = STORIES[CALENDAR](r).find((section) => section.id === CLOSED)!;
  const plate = plateOf("E", body);
  const [title, said] = [plate?.title, plate?.lede].map((node) => renderToStaticMarkup(node).replace(/<[^>]*>/g, ""));
  return { id, opens: number + (r.fr ? " " : ", ") + after, title, said };
}

/** The alt text a page gives the image of its card, in its Open Graph or its Twitter tags. */
function altOf(card: Metadata["openGraph"] | Metadata["twitter"]) {
  const [image] = [card?.images].flat();
  return image && typeof image === "object" && !(image instanceof URL) ? image.alt : undefined;
}

/**
 * The social card of the release calendar, against the last release of its rows: what its image
 * was drawn with, and its two alt texts. `staleCards` holds a card to the row `cardStat` picks,
 * and finds nothing to say when that row is an older release.
 */
export function releaseCard(data: Dataset, drawn = recorded(), tags = dataMetadata(data)): string[] {
  const [{ id, day }] = releasesOf(data);
  const { label, source } = rowsOf(data).find((row) => row.id === id)!;
  const figure = longDate(day, data.locale === "fr");
  const image = `public/og${data.slug}.jpg`;
  const was = drawn[image];
  const said: [where: string, now: string | undefined, last: string][] = [
    ["image", was && [was.figure, was.label, was.source].join(" · "), [figure, label, source].join(" · ")],
    ["og:image:alt", altOf(tags.openGraph), `${label} · ${figure}`],
    ["twitter:image:alt", altOf(tags.twitter), `${label} · ${figure}`],
  ];
  return said
    .filter(([, now, last]) => now !== last)
    .map(
      ([where, now, last]) =>
        `${image}, ${where}: ${now ? `"${now}"` : "nothing"} is not the last release, ${id}, "${last}": ` +
        `cardStat in src/lib/data-hub.ts picks its row, bun run data-og:generate ${CALENDAR} draws it`,
    );
}

/** What a page says once its tokens are replaced, against its rows. */
export function disagreements(id: string, locale: Locale, data: Dataset): string[] {
  const found = years(id, locale, data);
  const where = `${id}/${locale}.json`;
  const length = [...data.seoTitle].length;
  if (length > TITLE_MAX) found.push(`${where}: the title is ${length} characters long: ${data.seoTitle}`);
  for (const { page, faq, of } of RANKED) {
    if (page !== id) continue;
    const answer = words(data.faq[faq - 1].a);
    const places = of(data).flatMap(({ model }) =>
      model.replace(/ \(.*?\)/g, "").split(" + ").map((name) => ({ name, at: answer.indexOf(words(name)) })),
    );
    for (const { name, at } of places) if (at < 0) found.push(`${where}, faq ${faq}: ${name} is missing`);
    if (places.some(({ at }) => at < places[0].at))
      found.push(`${where}, faq ${faq}: ${places[0].name} should come first`);
  }
  for (const row of rowsOf(data))
    if (/^(?:Score le plus élevé|Highest score)/.test(row.note)) {
      const [first] = highest(rowsOf(data).filter(({ kind }) => kind === row.kind));
      if (first.valueInput! > row.valueInput!)
        found.push(`${where}, note of ${row.id}: ${first.model} has a higher score`);
    }
  if (id === CALENDAR) {
    const [{ name }] = releasesOf(data);
    if (!data.faq[0].a.includes(name)) found.push(`${where}, faq 1: ${name}, the last release, is missing`);
    const closed = { chapters: [reader(data).chapter(CLOSED)] };
    const releases = releasesOf(closed);
    const [last, first] = [releases[0], releases.at(-1)!];
    const [day, firstDay] = [last, first].map((one) => calendarDate(one.day, locale === "fr"));
    const { id: row, opens, title, said } = chapterE(data);
    if (row !== last.id || opens !== day) found.push(`${where}, chapter E: opens on ${row}, ${opens}, not on ${last.id}, ${day}`);
    if (!said.endsWith(` ${day}.`)) found.push(`${where}, chapter E: "${said}" does not end on ${day}, the day of ${last.name}`);
    if (!said.includes(` ${firstDay}, `)) found.push(`${where}, chapter E: "${said}" does not start on ${firstDay}, the day of ${first.name}`);
    const counted = launches(closed, locale === "fr");
    if (title !== counted) found.push(`${where}, chapter E: the title of plate E is "${title}", not "${counted}"`);
  }
  return found;
}

/** Pages, and observations without a row, last read more than 31 days before a day. */
export function stale(today: string, pages = DATASETS, observed = OBSERVED): string[] {
  const late = (day: string) => daysBetween(day, today) > STALE_AFTER;
  return [
    ...Object.values(pages).flatMap((files) =>
      LOCALES.flatMap((locale) => {
        const day = lastRead(rowsOf(files[locale]));
        return late(day) ? [`${files[locale].slug}: last read on ${day}, ${daysBetween(day, today)} days ago`] : [];
      }),
    ),
    ...observed
      .filter(({ seen }) => late(seen))
      .map(({ page, about, seen }) => `${page}, FAQ: seen on ${seen}, ${daysBetween(seen, today)} days ago: ${about}`),
  ];
}

/** The texts of the hub have no tokens: a date, a count or a model in them would be typed in. */
function hubTexts(locale: Locale): string[] {
  const { title, seoTitle, seoDescription } = DATA_HUBS[locale];
  const { methodology, chapters, ...file } = template(CALENDAR, locale);
  const empty = {
    ...file,
    intro: "",
    verifiedBadge: "",
    faq: [],
    methodology: { ...methodology, points: [] },
    internalLinks: { ...file.internalLinks, toThisPage: [] },
    chapters: chapters.map((chapter) => ({ ...chapter, question: "", description: "" })),
  };
  const length = [...seoTitle].length;
  return [
    ...hardCoded("hub", locale, { ...empty, title, seoTitle, seoDescription }),
    ...(length > TITLE_MAX ? [`hub.${locale}.json: the title is ${length} characters long: ${seoTitle}`] : []),
  ];
}

export const problems = () => [
  ...LOCALES.flatMap(hubTexts),
  ...staleCards(),
  ...LOCALES.flatMap((locale) => releaseCard(DATASETS[CALENDAR][locale])),
  ...Object.entries(DATASETS).flatMap(([id, files]) => [
    ...misdated(id, files),
    ...LOCALES.flatMap((locale) => [
      ...hardCoded(id, locale, template(id, locale)),
      ...disagreements(id, locale, files[locale]),
    ]),
  ]),
];

if (import.meta.main) {
  const inActions = Boolean(process.env.GITHUB_ACTIONS);
  for (const line of stale(new Date().toISOString().slice(0, 10)))
    console.warn(inActions ? `::warning title=Data Hub freshness::${line}` : `[warn] ${line}`);
  const found = problems();
  for (const line of found) console.error(inActions ? `::error title=Data Hub freshness::${line}` : `[fail] ${line}`);
  if (found.length) process.exit(1);
  console.log(`[ok] ${(Object.keys(DATASETS).length + 1) * LOCALES.length} Data Hub pages and their social cards take their dates, counts and models from their rows`);
}
