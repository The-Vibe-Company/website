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
