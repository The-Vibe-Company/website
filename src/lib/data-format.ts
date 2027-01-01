import type { Locale } from "@/i18n/routing";

export function formatUnit(unit: string, locale: Locale) {
  return locale === "fr"
    ? unit
    : unit
        .replace("étoiles GitHub", "GitHub stars")
        .replace("de résolution", "resolved")
        .replace("résolu", "resolved")
        .replace("des tâches", "of tasks")
        .replace("mois", "month")
        .replace("siège", "seat")
        .replace("utilisateur", "user")
        .replace(/\/ an$/, "/ year");
}

export function markdownRow(values: (string | number | null)[]) {
  return (
    "| " +
    values
      .map((v) =>
        String(v ?? "-")
          .replaceAll("|", "\\|")
          .replace(/\r?\n/g, " "),
      )
      .join(" | ") +
    " |"
  );
}

const NBSP = "\u00a0";

/**
 * Plain numbers are formatted by hand rather than with Intl: Node and the browser
 * do not always ship the same French separators, and one different space is a
 * hydration mismatch on every chart of the page. Thousands take a full space:
 * the thin one (U+202F) also belongs to Mongolian, a joined script, and browsers
 * drop the letter spacing of any figure that holds it.
 */
export function num(value: number, fr: boolean, min = 0, max = Math.max(min, 2)) {
  const [int, raw = ""] = Math.abs(value).toFixed(max).split(".");
  let dec = raw;
  while (dec.length > min && dec.endsWith("0")) dec = dec.slice(0, -1);
  return (
    (value < 0 ? "-" : "") +
    int.replace(/\B(?=(\d{3})+$)/g, fr ? NBSP : ",") +
    (dec && (fr ? "," : ".") + dec)
  );
}

export type Currency = "USD" | "EUR";
/** Thousands, millions or billions of a currency. */
export type Scale = "k" | "M" | "B";
/** How a row counts an amount: in which currency, and by how many at a time. */
export type Money = { currency: Currency; scale?: Scale };

/** Short scale of an amount, as each language writes it. */
export const magnitude = (scale: Scale, fr: boolean) =>
  fr && scale === "B" ? "Md" : scale;

const NAMED: [Currency, RegExp][] = [
  ["USD", /\bUSD\b|\$|\bdollars?\b/],
  ["EUR", /\bEUR\b|€|\beuros?\b/],
];

/**
 * The one currency the given words name: the `unit` of some rows, or a sentence
 * read in one. The files hold no other field for it. None, or two of them, stops
 * the build: no amount is ever shown in a currency its file does not give, and
 * two currencies never share an axis.
 */
export function currencyOf(...words: string[]): Currency {
  const found = new Set(
    words.flatMap((text) => {
      const named = NAMED.filter(([, name]) => name.test(text));
      return named.length ? named.map(([currency]) => currency) : [null];
    }),
  );
  const [currency] = found;
  if (found.size !== 1 || !currency)
    throw new Error(`Not one currency: ${words.join(" | ")}`);
  return currency;
}

/** A currency as a caption says it: "en euros", "in dollars". */
export const inWords = (currency: Currency, fr: boolean) =>
  (fr ? "en " : "in ") + (currency === "EUR" ? "euros" : "dollars");

/**
 * How a `unit` counts the first value of its row, when that value is an amount:
 * "milliards d'euros" is euros by the billion, "millions MAU / millions $" is
 * people first.
 */
export function moneyOf(unit: string): Money | null {
  const [first] = unit.split("/");
  if (!NAMED.some(([, name]) => name.test(first))) return null;
  return {
    currency: currencyOf(first),
    scale: /\b(?:milliards?|billions?|Md)/i.test(first)
      ? "B"
      : /\bmillions?\b|\bM ?(?:€|\$|EUR|USD)/.test(first)
        ? "M"
        : undefined,
  };
}

const formats = new Map<string, Intl.NumberFormat>();
type Digits = { min?: number; max?: number };

/**
 * An amount cut where its language cuts it: "8,00" then "$" in French, "$" then
 * "8.00" in English. Intl sets the digits and the side of the sign, in the
 * currency given and never in another. Its spaces become the one `num` uses:
 * they are all that differs from one runtime to the next.
 */
export function amount(
  value: number,
  fr: boolean,
  { currency, scale, min = 2, max = Math.max(min, 2) }: Money & Digits,
) {
  const key = [fr, currency, min, max].join();
  const format =
    formats.get(key) ??
    new Intl.NumberFormat(fr ? "fr" : "en", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: min,
      maximumFractionDigits: max,
    });
  formats.set(key, format);
  const parts = format.formatToParts(value);
  const digit = ({ type }: Intl.NumberFormatPart) =>
    type === "integer" || type === "fraction";
  const [from, to] = [parts.findIndex(digit), parts.findLastIndex(digit) + 1];
  const text = (some: Intl.NumberFormatPart[]) =>
    some.map((part) => part.value).join("").replace(/\s/g, NBSP);
  const sign = text(parts.slice(to));
  return {
    before: text(parts.slice(0, from)),
    number: text(parts.slice(from, to)),
    /** Space between the number and what follows, as the language wants it. */
    gap: sign.startsWith(NBSP) ? NBSP : "",
    after: (scale ? magnitude(scale, fr) : "") + sign.replace(NBSP, ""),
  };
}

/** "8,00 $" in French, "$8.00" in English; "200 Md€", "€200B" with a scale. */
export function price(value: number, fr: boolean, options: Money & Digits) {
  const { before, number, gap, after } = amount(value, fr, options);
  return before + number + gap + after;
}

export function percent(value: number, fr: boolean, min = 0, max = 1) {
  return num(value, fr, min, max) + (fr ? NBSP : "") + "%";
}

const MONTHS = {
  fr: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

/** And in full, as the sentences do. */
export const FULL_MONTHS = {
  fr: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};

/** The twelve months, as short as the dates write them. */
export const monthNames = (fr: boolean) => MONTHS[fr ? "fr" : "en"];

/** What a past price says in place of its day, when its source does not publish it. */
export const noDay = (fr: boolean) => (fr ? "date non publiée" : "date not published");

/** What tells the day a page was archived from the day its price took effect. */
export const capture = (fr: boolean) => (fr ? "capture archivée" : "archived capture");
export const captureOf = (day: string, fr: boolean) =>
  `${capture(fr)} ${fr ? "du" : "of"} ${day}`;
const inFigures = (iso: string, fr: boolean) => (fr ? iso.split("-").reverse().join("/") : iso);
/** The day a current price took effect: "en vigueur le 18/11/2026", "effective on 2026-11-18". */
export const effectiveOn = (iso: string, fr: boolean) =>
  (fr ? "en vigueur le " : "effective on ") + inFigures(iso, fr);
/** Or, for want of it, the day it was read: "relevé du 28/12/2026", "read on 2026-12-28". */
export const readOn = (iso: string, fr: boolean) =>
  (fr ? "relevé du " : "read on ") + inFigures(iso, fr);

/**
 * "28 déc. 2026" in French, "Dec 28, 2026" in English. Day, month and year are
 * read off the ISO string as the file writes them. No Date and no Intl: neither
 * a time zone, nor a week-based year, nor the runtime can print another year.
 */
export function calendarDate(iso: string, fr: boolean, months = MONTHS) {
  const [, year, month, day] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso) ?? [];
  const name = months[fr ? "fr" : "en"][Number(month) - 1];
  if (!name) throw new Error(`Not a calendar date: ${iso}`);
  return fr
    ? `${Number(day)} ${name} ${year}`
    : `${name} ${Number(day)}, ${year}`;
}

type Dated = { kind: string; effectiveDate?: string | null; dateIsCapture?: boolean };
/** Whether the day of a price is the one it was read, not the one it took effect. */
export const isReading = ({ kind, dateIsCapture }: Dated) => kind === "api" && Boolean(dateIsCapture);
/**
 * How a price says its day. A current one says whether it took effect or was read on it.
 * A past one took effect on a day that stands bare: a capture, or a day nobody published,
 * says so. Nothing when the row holds no word of it.
 */
export function dayWords(row: Dated, fr: boolean) {
  if (row.effectiveDate === undefined) return "";
  if (row.effectiveDate === null) return noDay(fr);
  if (row.kind === "api") return (isReading(row) ? readOn : effectiveOn)(row.effectiveDate, fr);
  const day = calendarDate(row.effectiveDate, fr);
  return row.dateIsCapture ? captureOf(day, fr) : day;
}

/** The same day as a sentence writes it: "1er mars 2023", "March 1, 2023". */
export const longDate = (iso: string, fr: boolean) =>
  calendarDate(iso, fr, FULL_MONTHS).replace(/^1 /, "1er ");
/** Its month alone: "janvier 2027", "January 2027". */
export const longMonth = (iso: string, fr: boolean) =>
  longDate(iso, fr).replace(fr ? /^\S+ / : / \d+,/, "");

/** "28, 30 et 31", "28, 30 and 31", or with another word before the last one. */
const series = (items: string[], fr: boolean, link = fr ? " et " : " and ") =>
  [items.slice(0, -1).join(", "), ...items.slice(-1)].filter(Boolean).join(link);

/** Each of some days once, in order, month by month. */
function byMonth(days: string[]) {
  const sorted = [...new Set(days)].sort();
  return [...new Set(sorted.map((day) => day.slice(0, 7)))].map((month) =>
    sorted.filter((day) => day.startsWith(month)),
  );
}

/**
 * Some days as a sentence lists them, once each and month by month: "le 1er janvier
 * 2027", "les 28 et 30 décembre 2026", "les 31 décembre 2026 et 1er janvier 2027". The
 * French article goes with their number; English has "January 1, 2027", "December 28
 * and 30, 2026".
 */
export function dayList(days: string[], fr: boolean) {
  const months = byMonth(days).map((some) => {
    const dates = some.map((day) => longDate(day, fr));
    const numbers = dates.map((date) => /\d+(?:er)?/.exec(date)![0]);
    return dates.at(-1)!.replace(numbers.at(-1)!, series(numbers, fr));
  });
  return (fr ? (new Set(days).size > 1 ? "les " : "le ") : "") + series(months, fr);
}

/**
 * The same days for what happened on one of them, as each address is opened on a single
 * day: "le 28, le 30 ou le 31 décembre 2026, ou le 1er janvier 2027", "on December 28, 30
 * or 31, 2026, or on January 1, 2027". English has its "on" in, which comes back.
 */
export function dayChoice(days: string[], fr: boolean) {
  const or = fr ? " ou " : " or ";
  const months = byMonth(days);
  const said = months.map((some) => {
    const dates = some.map((day) => longDate(day, fr));
    const numbers = dates.map((date) => (fr ? "le " : "") + /\d+(?:er)?/.exec(date)![0]);
    const last = dates.at(-1)!;
    return fr
      ? last.replace(/^\S+/, series(numbers, fr, or))
      : `on ${last.replace(/\d+/, series(numbers, fr, or))}`;
  });
  return series(said, fr, months.some(({ length }) => length > 1) ? `,${or}` : or);
}
