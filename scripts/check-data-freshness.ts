/**
 * Keeps the dates, counts and model names of the Data Hub texts tied to their rows.
 *
 *   bun run data:freshness-check
 *
 * It reads the title, meta description, introduction, badge and FAQ of each page as
 * `content/data` holds them, tokens included (see `src/lib/data-live.ts`), and fails when:
 *
 * - a title, a meta, an introduction or a badge has a year, a month or a count typed in;
 * - a FAQ gives a date, a year or a part of a year that no row of its page holds, or has
 *   typed in a day of reading or, in a question, a month: even right today, it would be
 *   wrong after the next refresh;
 * - one of these texts names a model that no row of the Data Hub knows, or the texts of
 *   the release calendar that announce the last release name one themselves;
 * - a FAQ that ranks models no longer has the ones the rows put first;
 * - once its tokens are replaced, a title is over 60 characters.
 *
 * It also warns, without failing, when the last reading of a page, or an observation that
 * has no row, is more than 31 days old. Days are compared in UTC. The test suite runs the
 * same checks: `src/lib/data-freshness.test.ts`.
 */
import { readFileSync } from "node:fs";
import { FULL_MONTHS } from "../src/lib/data-format";
import { dataFor, DATASETS, type Dataset, type Stat } from "../src/lib/data-hub";
import { daysBetween, releasesOf } from "../src/lib/data-live";
import { lastRead } from "../src/lib/data-viz";
import { DATA_HUBS } from "../src/lib/site";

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
    seen: "2026-12-28",
    texts: { fr: "Le 28 décembre 2026, cursor.com/pricing", en: "On December 28, 2026, cursor.com/pricing" },
  },
  {
    page: "modeles-open-weight",
    about: "Artificial Analysis lists N/A for Gemma 4 and Llama 4 Maverick",
    seen: "2026-12-28",
    texts: { fr: "Au 28 décembre 2026, leurs fiches", en: "As of December 28, 2026, their Artificial Analysis" },
  },
];

const DATE = {
  fr: new RegExp(String.raw`(?:\b(\d{1,2})(?:er)?\s+)?\b(${FULL_MONTHS.fr.join("|")})\b(?:\s+(\d{4}))?`, "gi"),
  en: new RegExp(String.raw`\b(${FULL_MONTHS.en.join("|")})\b(?:\s+(\d{1,2})(?!\d))?(?:,?\s+(\d{4}))?`, "g"),
};
/** What comes just before the day of a reading. */
const READING = {
  fr: /(?:(?:vérifi|relev|consult|rouvert|ouvert)\S*\s+(?:entre\s+)?(?:les?|au)|\bau)\s*$/i,
  en: /(?:(?:checked|read|verified|reopened)(?:\s+(?:on|between))?|\bas of)\s*$/i,
};
const SEASON = /\b(?:début|mi|fin|early|mid|late|the end of)[ -]20\d\d\b/gi;
/** Which third of its year a part of a year is: "fin 2026" is the last one. */
const third = (season: string) => (/^(?:début|early)/i.test(season) ? 0 : /^mi/i.test(season) ? 1 : 2);
const YEAR = /(?<![\d/])(?:19|20)\d\d(?![\d/])/g;
const COUNT =
  /(?<![\d.,])\d+ (?:(?:AI|verified|official|public|primary|paired|source) )?(?:chiffres|statistiques|données|sources?|pages|jalons|scores|modèles|prix|figures|statistics|milestones|data points|models|prices)\b/gi;
const MODEL =
  /\b(?:Claude|GPT|Grok|Gemini|Gemma|Llama|Mistral|Mixtral|Kimi|GLM|DeepSeek|Qwen|Muse|MiniMax|PaLM)(?:[ -][A-Z][a-z]+)*[ -]?[A-Z]?\d[\d.]*\d?(?:[ -][A-Z][a-z]+)*|\bgpt-(?:oss-)?\d[\w.-]*/g;

type Day = { text: string; day?: number; month: number; year?: string; reading: boolean };
function datesIn(text: string, locale: Locale): Day[] {
  return [...text.matchAll(DATE[locale])].flatMap((match) => {
    const [day, name, year] = locale === "fr" ? match.slice(1) : [match[2], match[1], match[3]];
    if (!day && !year) return [];
    return {
      text: match[0].trim(),
      ...(day && { day: Number(day) }),
      month: FULL_MONTHS[locale].indexOf(locale === "fr" ? name.toLowerCase() : name),
      year,
      reading: READING[locale].test(text.slice(0, match.index)),
    };
  });
}

const words = (text: string) => ` ${text.toLowerCase().replace(/[^\p{L}\d.]+/gu, " ").replace(/\.(?= |$)/g, "")} `;
const rowsOf = (data: Dataset) => data.chapters.flatMap<Stat>(({ stats }) => stats);
/** What the rows say, apart from the days they were read. */
const told = (data: Dataset) =>
  rowsOf(data).map((row) => [row.model, row.figure, row.label, row.note, row.sample, row.year].join(" ; "));

const known = Object.fromEntries(
  LOCALES.map((locale) => [locale, words(dataFor(locale).datasets.flatMap(told).join(" ; "))]),
);

/** The file of a page, with its tokens. */
export const template = (id: string, locale: Locale): Dataset =>
  JSON.parse(readFileSync(new URL(`../content/data/${id}/${locale}.json`, import.meta.url), "utf8"));

/** What is typed in a file and should come from its rows. */
export function hardCoded(id: string, locale: Locale, file: Dataset): string[] {
  const found: string[] = [];
  const rows = told(file).join(" ; ");
  const facts = datesIn(rows, locale).filter(({ reading }) => !reading);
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

    for (const iso of text.match(/\b\d{4}-\d{2}-\d{2}\b|\b\d{2}\/\d{2}\/\d{4}\b/g) ?? []) fail(iso, "is typed in");
    const dates = datesIn(text, locale);
    for (const date of dates) {
      if (!fixed) fail(date.text, "is typed in, use a token");
      else if (!date.day && field.endsWith("question")) fail(date.text, "is typed in, use {month}");
      else if (date.reading) fail(date.text, "is a day of reading, use {on:…} or {asOf:…}");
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
        (!seasons.has(words(season)) &&
          !close.some(({ month, year }) => year === season.slice(-4) && Math.floor(month / 4) === third(season)))
      )
        fail(season, fixed ? "is in no row of the page" : "is typed in, use {season}");
    // The year of a date or of a part of a year has just been checked with it.
    const rest = dates.reduce((left, date) => left.replace(date.text, "·"), text).replace(SEASON, "·");
    for (const year of rest.match(YEAR) ?? [])
      if (!fixed || !years.has(year)) fail(year, fixed ? "is in no row of the page" : "is typed in, use a token");
    if (!fixed) for (const count of text.match(COUNT) ?? []) fail(count, "is typed in, use {count} or {sources}");
    for (const model of text.match(MODEL) ?? []) {
      if (id === CALENDAR && (!fixed || field.startsWith("faq 1 "))) fail(model, "is typed in, use {latest} or {after:…}");
      else if (!known[locale].includes(words(model))) fail(model, "is a model no row knows");
    }
  };
  for (const field of ["title", "seoTitle", "seoDescription", "intro", "verifiedBadge"] as const)
    check(field, file[field], false);
  file.faq.forEach(({ q, a }, i) => {
    check(`faq ${i + 1} question`, q, true, a);
    check(`faq ${i + 1} answer`, a, true);
  });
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

/** What a page says once its tokens are replaced, against its rows. */
export function disagreements(id: string, locale: Locale, data: Dataset): string[] {
  const found: string[] = [];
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
  if (id === CALENDAR) {
    const [{ name }] = releasesOf(data);
    if (!data.faq[0].a.includes(name)) found.push(`${where}, faq 1: ${name}, the last release, is missing`);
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
  const empty = { ...template(CALENDAR, locale), intro: "", verifiedBadge: "", faq: [] };
  const length = [...seoTitle].length;
  return [
    ...hardCoded("hub", locale, { ...empty, title, seoTitle, seoDescription }),
    ...(length > TITLE_MAX ? [`hub.${locale}.json: the title is ${length} characters long: ${seoTitle}`] : []),
  ];
}

export const problems = () => [
  ...LOCALES.flatMap(hubTexts),
  ...Object.entries(DATASETS).flatMap(([id, files]) =>
    LOCALES.flatMap((locale) => [
      ...hardCoded(id, locale, template(id, locale)),
      ...disagreements(id, locale, files[locale]),
    ]),
  ),
];

if (import.meta.main) {
  const inActions = Boolean(process.env.GITHUB_ACTIONS);
  for (const line of stale(new Date().toISOString().slice(0, 10)))
    console.warn(inActions ? `::warning title=Data Hub freshness::${line}` : `[warn] ${line}`);
  const found = problems();
  for (const line of found) console.error(inActions ? `::error title=Data Hub freshness::${line}` : `[fail] ${line}`);
  if (found.length) process.exit(1);
  console.log(`[ok] ${(Object.keys(DATASETS).length + 1) * LOCALES.length} Data Hub pages take their dates, counts and models from their rows`);
}
