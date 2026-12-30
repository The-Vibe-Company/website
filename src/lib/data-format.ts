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
 * Numbers are formatted by hand rather than with Intl: Node and the browser do
 * not always ship the same French separators, and one different space is a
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

export type Currency = "$" | "€";

/** Short scale of an amount, as each language writes it. */
export const magnitude = (scale: "M" | "B", fr: boolean) =>
  fr && scale === "B" ? "Md" : scale;

/** "8,00 $" in French, "$8.00" in English. `suffix` holds a magnitude (Md, B, M, k). */
export function price(
  value: number,
  fr: boolean,
  { min = 2, max = Math.max(min, 2), sign = "$" as Currency, suffix = "" } = {},
) {
  const n = num(value, fr, min, max);
  return fr
    ? n + NBSP + suffix + sign
    : sign + n + suffix;
}

export function percent(value: number, fr: boolean, min = 0, max = 1) {
  return num(value, fr, min, max) + (fr ? NBSP : "") + "%";
}

const MONTHS = {
  fr: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

/** The twelve months, as short as the dates write them. */
export const monthNames = (fr: boolean) => MONTHS[fr ? "fr" : "en"];

/**
 * "28 déc. 2026" in French, "Dec 28, 2026" in English. Day, month and year are
 * read off the ISO string as the file writes them. No Date and no Intl: neither
 * a time zone, nor a week-based year, nor the runtime can print another year.
 */
export function calendarDate(iso: string, fr: boolean) {
  const [, year, month, day] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso) ?? [];
  const name = MONTHS[fr ? "fr" : "en"][Number(month) - 1];
  if (!name) throw new Error(`Not a calendar date: ${iso}`);
  return fr
    ? `${Number(day)} ${name} ${year}`
    : `${name} ${Number(day)}, ${year}`;
}
