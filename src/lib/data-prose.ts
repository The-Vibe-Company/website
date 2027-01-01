import { dayList, longDate, longMonth } from "./data-format";

/**
 * Many of the most telling figures live in the sentences of a row (its note,
 * its label) rather than in a numeric field. The charts read them from there at
 * build time, so no figure is ever retyped in the code: `pick` takes the exact
 * wording around the numbers, with `#` where each number stands, and fails the
 * build if the sentence no longer matches.
 *
 * The French rows are the reference for both languages. The two files carry
 * the same values, and the French notation ("1 563,4") has a single reading.
 * Only a plan sold in euros in France and in dollars elsewhere is read in both.
 */
const NUMBER = {
  fr: String.raw`(?<![\d,])(\d{1,3}(?: \d{3})+(?:,\d+)?|\d+(?:,\d+)?)`,
  en: String.raw`(?<![\d.])(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)`,
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function pick(
  text: string,
  template: string,
  lang: keyof typeof NUMBER = "fr",
): number[] {
  const match = new RegExp(
    template.split("#").map(escape).join(NUMBER[lang]),
  ).exec(text);
  if (!match) throw new Error(`"${template}" not found in "${text}"`);
  const [group, point] = lang === "fr" ? [" ", ","] : [",", "."];
  return match
    .slice(1)
    .map((raw) => Number(raw.replaceAll(group, "").replace(point, ".")));
}

type Read = { kind: string; year?: string | null; checkedAt: string };

/** The rows a sentence speaks for: all it is given, or those its word names. */
function spoken(rows: Read[], whom: string) {
  if (!whom) return rows;
  if (whom === "current") return rows.filter(({ kind }) => kind !== "api-history");
  const [from, to] = whom.split("-");
  return rows.filter(({ kind, year }) => kind === "release" && year && from <= year && (!to || year <= to));
}

/**
 * The other way round: what a sentence says of its own rows, how many they are and when
 * they were read, is written in from the rows. The files hold a word in its place:
 *
 *   {count}            how many figures there are
 *   {days}             every day one was read: "le 1er janvier 2027" ("January 1, 2027")
 *   {day}, {month}     the last of these days, its month: "1er janvier 2027", "janvier 2027"
 *   {days:current}     for the prices of today alone, without their history
 *   {days:2019-2024}   for the releases of these years alone, {days:-2024} and {days:2025-}
 *                      for those up to a year or since one
 *   {then:2019-2024}   the days of a second group, right after the words of the first:
 *                      ", les 30 et 31 décembre 2026" (", on December 30 and 31, 2026"),
 *                      or " et" (" and") when they are the days already given
 *
 * `more` writes the words that take more than the rows of a sentence, as those of
 * data-live.ts do.
 *
 * A word that means nothing, or names no row, stops the build.
 */
export function fill(
  text: string,
  rows: Read[],
  fr: boolean,
  more: (what: string, whom: string) => string | undefined = () => undefined,
) {
  let given: string | undefined;
  return text.replace(/\{([^{}]*)\}/g, (word, inside: string) => {
    const [what, whom = ""] = inside.split(":");
    const days = spoken(rows, whom).map(({ checkedAt }) => checkedAt).sort();
    const last = days.at(-1);
    const list = last && dayList(days, fr);
    const then = list === given ? (fr ? " et" : " and") : `, ${fr ? "" : "on "}${list}`;
    const said =
      (last
        ? new Map([
          ["count", String(days.length)],
          ["days", list],
          ["then", given && then],
          ["day", longDate(last, fr)],
          ["month", longMonth(last, fr)],
        ]).get(what)
        : undefined) ??
      more(what, whom);
    if (said === undefined) throw new Error(`Nothing to write for ${word} in "${text}"`);
    if (what === "days" || what === "then") given = list;
    return said;
  });
}
