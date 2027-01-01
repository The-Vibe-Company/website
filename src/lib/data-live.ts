import { FULL_MONTHS, longDate } from "./data-format";
import type { Dataset, Stat } from "./data-hub";
import { iso, lastRead } from "./data-viz";

/**
 * The dates, counts and latest releases that the titles, metas, introductions and FAQs
 * of the Data Hub give. Their sentences stay in `content/data/<page>/<locale>.json`, with
 * a token where such a value stands; it is worked out here from the rows, when the
 * files are loaded. Pages, metadata, JSON-LD and exports then all read the same text.
 *
 * In the examples, the rows were last read on 2027-01-01.
 *
 *   {year} {month} {day}   2027 · janvier 2027 · 1er janvier 2027: the last reading
 *   {season} {seasonal}    début 2027, early 2027 · early-2027, before a noun in English
 *   {count} {sources}      rows and primary sources of the page
 *   {days}                 every day a row was read: "les 31 décembre 2026 et 1er janvier 2027"
 *   {on} {on:a,b}          when all the rows, or those ones, were read: "le 1er janvier 2027",
 *                          "entre le 28 et le 30 décembre 2026"
 *   {asOf:a,b}             the day all of those rows had been read by
 *   {from:a,b}             nothing: names the rows of figures the sentence gives without a day,
 *                          for the check of scripts/check-data-freshness.ts
 *   {onCurrent}            {on}, for the current prices of the pricing page
 *   {historyMonth}         month of its oldest price
 *   {frontier}             models on the Pareto frontier, on the page of price and intelligence
 *
 * On the releases page:
 *
 *   {firstYear} {firstMonth} {lastMonth}   of the releases listed
 *   {onRecent} {recentYears}               readings and years of the releases since 2025
 *   {onHistory} {historyYears}             and of the earlier ones
 *   {latest} {latestDay} {latestYear}      the last release, or all those of its day
 *   {after:1} {after:2}                    "dix jours après Claude Opus 5.6 et Sonnet 5.6 (21 décembre)":
 *                                          since the last release day but one, but two
 *   {newest}                               names of the last three, or fewer to keep to META_MAX
 *
 * A row is named by its id, with "en/" before it when the sentence quotes the other
 * language's page, as the French FAQ does for prices in the United States. Days are
 * read off ISO strings and counted in UTC, so no time zone can move one.
 */

/** What a search result shows of a description. */
export const META_MAX = 160;
/** The releases page checks those of 2019 to 2024 apart: they come from history.csv. */
const HISTORY_END = "2025";

const TOKEN = /\{([a-zA-Z]+)(?::([^{}]*))?\}/g;

const WORDS = {
  fr: ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize"],
  en: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"],
};

/** Whole days from one ISO day to a later one. */
export const daysBetween = (from: string, to: string) =>
  (Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 864e5;

/** "janvier 2027", "January 2027". */
export const monthOf = (day: string, fr: boolean) =>
  `${FULL_MONTHS[fr ? "fr" : "en"][Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`;

/** "1er janvier", "January 1": a day without its year. */
const dayOnly = (day: string, fr: boolean) => longDate(day, fr).replace(/,? \d{4}$/, "");

/** "début 2027", "early 2027". */
function season(day: string, fr: boolean) {
  const third = Math.floor((Number(day.slice(5, 7)) - 1) / 4);
  return (fr ? ["début ", "mi-", "fin "] : ["early ", "mid-", "late "])[third] + day.slice(0, 4);
}

/** "le 1er janvier 2027", "entre le 28 et le 30 décembre 2026", "between December 28 and 30, 2026". */
function span(days: string[], fr: boolean) {
  const sorted = days.toSorted();
  const [from, to] = [sorted[0], sorted.at(-1)!];
  const last = longDate(to, fr);
  if (from === to) return (fr ? "le " : "on ") + last;
  const [year, month] = [4, 7].map((end) => from.slice(0, end) === to.slice(0, end));
  const day = (one: string) => dayOnly(one, true).split(" ")[0];
  if (fr) return `entre le ${month ? day(from) : year ? dayOnly(from, fr) : longDate(from, fr)} et le ${last}`;
  return `between ${year ? dayOnly(from, fr) : longDate(from, fr)} and ${month ? `${Number(to.slice(8))}, ${to.slice(0, 4)}` : last}`;
}

/** "a, b et c", "a, b and c". */
const list = (items: string[], fr: boolean) =>
  items.length < 2 ? items.join() : `${items.slice(0, -1).join(", ")} ${fr ? "et" : "and"} ${items.at(-1)}`;

const rowsOf = (data: Dataset) => data.chapters.flatMap<Stat>(({ stats }) => stats);

/** The releases of a dataset, the last one first. Of two on one day, the one added last. */
export const releasesOf = (data: Dataset) =>
  rowsOf(data)
    .filter(({ kind }) => kind === "release")
    .map((row) => ({ name: row.model, day: iso(row), checkedAt: row.checkedAt }))
    .reverse()
    .sort((a, b) => b.day.localeCompare(a.day));

/** What each token stands for on one page. `other` is that page in the other language. */
function values(data: Dataset, other: Dataset): Record<string, (ids: string) => string> {
  const fr = data.locale === "fr";
  const rows = rowsOf(data);
  const last = lastRead(rows);
  const read = (some: { checkedAt: string }[]) => some.map(({ checkedAt }) => checkedAt);
  const named = (ids: string) =>
    ids.split(",").map((id) => {
      const [, locale, own] = /^(?:(fr|en)\/)?(.+)$/.exec(id.trim()) ?? [];
      const file = locale && locale !== data.locale ? other : data;
      const row = rowsOf(file).find((one) => one.id === own);
      if (!row) throw new Error(`Unknown row in ${data.slug}: ${id}`);
      return row;
    });
  const common = {
    year: () => last.slice(0, 4),
    month: () => monthOf(last, fr),
    day: () => longDate(last, fr),
    season: () => season(last, fr),
    seasonal: () => season(last, fr).replace(" ", "-"),
    count: () => String(rows.length),
    sources: () => String(data.methodology.sources.length),
    days: () => {
      const all = [...new Set(read(rows))].sort();
      return (fr ? (all.length > 1 ? "les " : "le ") : "") + list(all.map((day) => longDate(day, fr)), fr);
    },
    on: (ids: string) => span(read(ids ? named(ids) : rows), fr),
    asOf: (ids: string) => longDate(lastRead(named(ids)), fr),
    from: (ids: string) => named(ids).map(() => "").join(""),
  };

  const past = rows.flatMap(({ kind, effectiveDate }) =>
    kind === "api-history" && effectiveDate ? [effectiveDate] : [],
  );
  const releases = releasesOf(data);
  return {
    ...common,
    ...(past.length && {
      onCurrent: () => span(read(rows.filter(({ kind }) => kind !== "api-history")), fr),
      historyMonth: () => monthOf(past.toSorted()[0], fr),
    }),
    ...(rows.some((row) => "blendedPrice" in row) && { frontier: () => String(data.chapters[0].stats.length) }),
    ...(releases.length && releaseValues(releases, fr)),
  };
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
  const on = (some: typeof releases) => span(some.map(({ checkedAt }) => checkedAt), fr);
  return {
    firstYear: () => first.day.slice(0, 4),
    firstMonth: () => monthOf(first.day, fr),
    lastMonth: () => monthOf(latest.day, fr),
    onRecent: () => on(recent),
    recentYears: () => years(recent, true),
    onHistory: () => on(history),
    historyYears: () => years(history),
    latest: () => names(latest.day),
    latestDay: () => longDate(latest.day, fr),
    latestYear: () => latest.day.slice(0, 4),
    after: (place: string) => {
      const before = days[Number(place)];
      const gap = daysBetween(before, latest.day);
      const count = WORDS[fr ? "fr" : "en"][gap] ?? String(gap);
      const unit = (fr ? "jour" : "day") + (gap > 1 ? "s" : "");
      const same = before.slice(0, 4) === latest.day.slice(0, 4);
      const day = same ? dayOnly(before, fr) : longDate(before, fr);
      return `${count} ${unit} ${fr ? "après" : "after"} ${names(before)} (${day})`;
    },
  };
}

/** A dataset as its pages publish it, every token replaced. An unknown one stops the build. */
export function withLiveTexts(data: Dataset, other: Dataset): Dataset {
  const known = values(data, other);
  const fill = (text: string) =>
    text.replace(TOKEN, (token, name: string, ids = "") => {
      if (!Object.hasOwn(known, name)) throw new Error(`Unknown token in ${data.slug}: ${token}`);
      return known[name](ids);
    });
  /** The names a description has room for: three, two, or the last one alone. */
  const describe = (text: string) => {
    if (!text.includes("{newest}")) return fill(text);
    const names = releasesOf(data).map(({ name }) => name);
    const fitted = [3, 2, 1].map((n) => fill(text.replace("{newest}", names.slice(0, n).join(", "))));
    return fitted.find(({ length }) => length <= META_MAX) ?? fitted.at(-1)!;
  };
  return {
    ...data,
    title: fill(data.title),
    seoTitle: fill(data.seoTitle),
    seoDescription: describe(data.seoDescription),
    intro: fill(data.intro),
    verifiedBadge: fill(data.verifiedBadge),
    faq: data.faq.map(({ q, a }) => ({ q: fill(q), a: fill(a) })),
  };
}
