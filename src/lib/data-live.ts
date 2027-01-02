import { dayChoice, dayList, FULL_MONTHS, longDate, longMonth } from "./data-format";
import type { Dataset, Stat } from "./data-hub";
import { iso, lastRead } from "./data-viz";

/**
 * The words that `fill` (data-prose.ts) does not write from the rows of a sentence alone,
 * for the titles, metas, introductions, badges, FAQs, methods and notes of the Data Hub. In the examples,
 * the rows were last read on 2027-01-01.
 *
 *   {year}                 2027: the year the page is about, as its `titleYearSource` tells (see titleYear)
 *   {season} {seasonal}    début 2027, early 2027 · early-2027, before a noun in English
 *   {sources}              primary sources of the page
 *   {days:a,b} {day:a,b}   {days} and {day}, for the rows of these ids
 *   {eitherDay}            {days}, when each row was read on one of them: "le 28 ou le 30
 *                          décembre 2026", "on December 28 or 30, 2026"
 *   {from:a,b}             nothing: names the rows of figures the sentence gives without a day,
 *                          for the check of scripts/check-data-freshness.ts
 *   {historyMonth}         month of the oldest price of the pricing page
 *   {frontier}             models on the Pareto frontier, on the page of price and intelligence
 *
 * On the releases page:
 *
 *   {firstYear} {firstMonth} {lastMonth}   of the releases listed
 *   {recentYears} {historyYears}           years of the releases since 2025, and before
 *   {latest} {latestDay} {latestYear}      the last release, or all those of its day
 *   {after:1} {after:2}                    "dix jours après Claude Opus 5.6 et Sonnet 5.6 (21 décembre)":
 *                                          since the last release day but one, but two
 *   {newest}                               in the description alone: names of the last three
 *                                          releases, or fewer to keep to META_MAX
 *
 * A row is named by its id, with "en/" before it when the sentence quotes the other
 * language's page, as the French FAQ does for prices in the United States. Days are
 * read off ISO strings and counted in UTC, so no time zone can move one.
 */

/** What a search result shows of a description. */
export const META_MAX = 160;
/** The releases page checks those of 2019 to 2024 apart: they come from history.csv. */
const HISTORY_END = "2025";

const WORDS = {
  fr: ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"],
  en: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"],
};
const TENS = {
  fr: ["vingt", "trente", "quarante", "cinquante", "soixante"],
  en: ["twenty", "thirty", "forty", "fifty", "sixty"],
};
/** Past this many days, an interval is written in figures. */
const DAYS_IN_WORDS = 16;

/** "onze", "vingt et un", "eleven", "twenty-one": a count in words up to 69, in figures past it. */
export function spelled(count: number, fr: boolean) {
  const lang = fr ? "fr" : "en";
  if (count < 20) return WORDS[lang][count];
  const ten = TENS[lang][Math.floor(count / 10) - 2];
  if (!ten) return String(count);
  const unit = count % 10;
  if (!unit) return ten;
  return ten + (fr && unit === 1 ? " et " : "-") + WORDS[lang][unit];
}

/** Whole days from one ISO day to a later one. */
export const daysBetween = (from: string, to: string) =>
  (Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 864e5;

/** "1er janvier", "January 1": a day without its year. */
const dayOnly = (day: string, fr: boolean) => longDate(day, fr).replace(/,? \d{4}$/, "");

/** "début 2027", "early 2027". */
function season(day: string, fr: boolean) {
  const third = Math.floor((Number(day.slice(5, 7)) - 1) / 4);
  return (fr ? ["début ", "mi-", "fin "] : ["early ", "mid-", "late "])[third] + day.slice(0, 4);
}

/** "a, b et c", "a, b and c". */
const list = (items: string[], fr: boolean) =>
  items.length < 2 ? items.join() : `${items.slice(0, -1).join(", ")} ${fr ? "et" : "and"} ${items.at(-1)}`;

const rowsOf = (data: Pick<Dataset, "chapters">) => data.chapters.flatMap<Stat>(({ stats }) => stats);

/** The releases of a dataset, the last one first. Of two on one day, the one added last. */
export const releasesOf = (data: Pick<Dataset, "chapters">) =>
  rowsOf(data)
    .filter(({ kind }) => kind === "release")
    .map((row) => ({ id: row.id, name: row.model, day: iso(row) }))
    .reverse()
    .sort((a, b) => b.day.localeCompare(a.day));

/** The last day something was released: what came out, and the row of the one added last. */
export function lastRelease(data: Pick<Dataset, "chapters">, fr: boolean) {
  const releases = releasesOf(data);
  const [{ id, day }] = releases;
  return { id, day, names: list(releases.filter((one) => one.day === day).map(({ name }) => name), fr) };
}

/** "De juin à décembre, onze lancements", "From June to December, eleven launches": how many releases, and over which months. */
export function launches(data: Pick<Dataset, "chapters">, fr: boolean) {
  const releases = releasesOf(data);
  const [from, to] = [releases.at(-1)!, releases[0]].map(
    ({ day }) => FULL_MONTHS[fr ? "fr" : "en"][Number(day.slice(5, 7)) - 1],
  );
  const count = `${spelled(releases.length, fr)} ${fr ? "lancement" : "launch"}${releases.length > 1 ? (fr ? "s" : "es") : ""}`;
  if (from === to) return `${fr ? "En" : "In"} ${from}, ${count}`;
  return fr ? `${/^[ao]/.test(from) ? "D’" : "De "}${from} à ${to}, ${count}` : `From ${from} to ${to}, ${count}`;
}

/**
 * "Deux sorties au printemps, huit à partir de septembre", "Two in spring, eight from September on":
 * how many releases came out in the spring of their first year, March 20 to June 20, and how many
 * since its September, a later year included. Any other one is on the calendar, in neither count.
 */
export function springAndSeptember(data: Pick<Dataset, "chapters">, fr: boolean) {
  const days = releasesOf(data).map(({ day }) => day);
  const year = days.at(-1)!.slice(0, 4);
  const spring = days.filter((day) => day >= `${year}-03-20` && day <= `${year}-06-20`).length;
  const september = days.filter((day) => day >= `${year}-09-01`).length;
  // "Sortie" is feminine: "une", "vingt et une". No count ends this way in English.
  const [first, then] = [spring, september].map((count) => spelled(count, fr).replace(/un$/, "une"));
  const title = fr
    ? `${first} ${spring > 1 ? "sorties" : "sortie"} au printemps, ${then} à partir de septembre`
    : `${first} in spring, ${then} from September on`;
  return title[0].toUpperCase() + title.slice(1);
}

/** The last of some years, none when there are none. */
const latestYear = (years: string[]) => years.toSorted().at(-1);

/**
 * Where a page takes the year of its title and its meta from: its `titleYearSource`.
 *
 *   reading   a state of things today (prices, scores): the year of the last reading
 *   release   the calendar of releases: the year of the last one listed
 *   study     surveys and official figures: the `year` of the most recent row. A row marked
 *             `forecast` (a projection, a date still to come) does not count, nor does a year
 *             after the one its row was read in: neither has been observed.
 */
const TITLE_YEARS: Record<string, (data: Dataset) => string | undefined> = {
  reading: (data) => lastRead(rowsOf(data)).slice(0, 4),
  release: (data) => latestYear(releasesOf(data).map(({ day }) => day.slice(0, 4))),
  study: (data) =>
    latestYear(
      rowsOf(data).flatMap(({ year, forecast, checkedAt }) =>
        year && !forecast && year <= checkedAt.slice(0, 4) ? [year] : [],
      ),
    ),
};
export const titleYear = (data: Dataset) =>
  Object.hasOwn(TITLE_YEARS, data.titleYearSource) ? TITLE_YEARS[data.titleYearSource](data) : undefined;

/** What each word stands for on one page. `other` is that page in the other language. */
export function wordsFor(data: Dataset, other: Dataset) {
  const fr = data.locale === "fr";
  const rows = rowsOf(data);
  const last = lastRead(rows);
  const named = (ids: string) =>
    ids.split(",").flatMap((id) => {
      const [, locale, own] = /^(?:(fr|en)\/)?(.+)$/.exec(id.trim()) ?? [];
      return rowsOf(locale && locale !== data.locale ? other : data).find((one) => one.id === own) ?? [];
    });
  /** Whether a word names rows, and one of them does not exist. */
  const lost = (what: string, ids: string) =>
    ["days", "day", "from"].includes(what) && named(ids).length < ids.split(",").length;
  const past = rows.flatMap(({ kind, effectiveDate }) =>
    kind === "api-history" && effectiveDate ? [effectiveDate] : [],
  );
  const releases = releasesOf(data);
  const words: Record<string, (ids: string) => string | undefined> = {
    year: () => titleYear(data),
    season: () => season(last, fr),
    seasonal: () => season(last, fr).replace(" ", "-"),
    sources: () => String(data.methodology.sources.length),
    days: (ids) => dayList(named(ids).map(({ checkedAt }) => checkedAt), fr),
    day: (ids) => longDate(lastRead(named(ids)), fr),
    eitherDay: () => dayChoice(rows.map(({ checkedAt }) => checkedAt), fr),
    from: (ids) => named(ids).map(() => "").join(""),
    ...(past.length && { historyMonth: () => longMonth(past.toSorted()[0], fr) }),
    ...(rows.some((row) => "blendedPrice" in row) && { frontier: () => String(data.chapters[0].stats.length) }),
    ...(releases.length && releaseValues(releases, fr)),
  };
  // `fill` stops the build on a word without a value: one unknown, or naming an unknown row.
  return (what: string, whom: string) =>
    Object.hasOwn(words, what) && !lost(what, whom) ? words[what](whom) : undefined;
}

function releaseValues(releases: ReturnType<typeof releasesOf>, fr: boolean) {
  const [latest, first] = [releases[0], releases.at(-1)!];
  const [recent, history] = [true, false].map((late) =>
    releases.filter(({ day }) => day >= HISTORY_END === late),
  );
  const years = (some: typeof releases, pair = false) => {
    const [from, to] = [some.at(-1)!, some[0]].map(({ day }) => day.slice(0, 4));
    if (from === to) return from;
    return [from, to].join(pair && Number(to) - Number(from) === 1 ? (fr ? " et " : " and ") : fr ? " à " : " to ");
  };
  /** The days something came out, the last one first, and what did. */
  const days = [...new Set(releases.map(({ day }) => day))];
  const names = (day: string) => list(releases.filter((one) => one.day === day).map(({ name }) => name), fr);
  return {
    firstYear: () => first.day.slice(0, 4),
    firstMonth: () => longMonth(first.day, fr),
    lastMonth: () => longMonth(latest.day, fr),
    recentYears: () => years(recent, true),
    historyYears: () => years(history),
    latest: () => names(latest.day),
    latestDay: () => longDate(latest.day, fr),
    latestYear: () => latest.day.slice(0, 4),
    after: (place: string) => {
      const before = days[Number(place)];
      const gap = daysBetween(before, latest.day);
      const count = gap > DAYS_IN_WORDS ? String(gap) : spelled(gap, fr);
      const unit = (fr ? "jour" : "day") + (gap > 1 ? "s" : "");
      const same = before.slice(0, 4) === latest.day.slice(0, 4);
      const day = same ? dayOnly(before, fr) : longDate(before, fr);
      return `${count} ${unit} ${fr ? "après" : "after"} ${names(before)} (${day})`;
    },
  };
}
