import { describe, expect, test } from "bun:test";
import { inDisc, LEAST, TYPE, type Measure } from "./data-disc";
import { dataFor } from "./data-hub";

/*
 * Every row of the files, set for the disc of the screens in use. The page itself
 * is read in Chrome, in its own fonts, by scripts/check-hub-dial.ts.
 */

/** Room for a reading by width of the screen, in px, as measured on the page. */
const DISCS = { 320: 95, 390: 117.6, 1024: 125.8, 1280: 150.1, 1440: 169.6 };

/**
 * The fonts are not in the repository. All letters of Geist Mono are 0.6em wide,
 * and in Geist no label of the files goes over half an em per letter on average.
 */
const measure: Measure = (part, words, size) =>
  words.map((word) => {
    const { mono, tracking, spacing } = TYPE[part];
    const spaces = word.match(/[ \u00a0]/g)?.length ?? 0;
    return size * (word.length * ((mono ? 0.6 : 0.5) + tracking) + spaces * spacing);
  });
const plain = (text: string) => text.replaceAll("\u00a0", " ");

describe.each(["fr", "en"])("readings of the hub dial (%s)", (locale) => {
  const rows = dataFor(locale).datasets.flatMap(({ chapters }) =>
    chapters.flatMap(({ stats }) => stats),
  );

  test.each(Object.entries(DISCS))("whole and inside the disc at %spx", (width, radius) => {
    const link = Number(width) < 1024 ? undefined : "Voir la ligne";
    for (const { id, figure, label } of rows) {
      const parts = inDisc({ figure, label, link }, radius, measure)!;
      // Not a word is missing, and none is too small to read.
      const [first, second] = parts.map(({ lines }) => plain(lines.join(" ")));
      expect([id, first, second]).toEqual([id, plain(figure), plain(label)]);
      expect(Math.min(...parts.map(({ size }) => size))).toBeGreaterThanOrEqual(LEAST);
      // The parts are drawn one under the other, around the centre of the disc.
      const pitch = ({ part, size }: (typeof parts)[number]) => size * TYPE[part].leading;
      let top = -parts.reduce((sum, p) => sum + p.over + p.lines.length * pitch(p), 0) / 2;
      for (const part of parts) {
        top += part.over;
        for (const long of measure(part.part, part.lines, part.size)) {
          const far = Math.abs(top + pitch(part) / 2) + part.size / 2;
          expect(Math.hypot(long / 2, far), id).toBeLessThanOrEqual(radius);
          top += pitch(part);
        }
      }
    }
  });

  test("no break parts a price from its currency, its tax or its unit", () => {
    for (const { figure, label } of rows)
      for (const { lines } of inDisc({ figure, label }, DISCS[320], measure)!)
        expect(lines.join("\n")).not.toMatch(
          /\n(Md)?[%$€:/](\s|$)|[$€]\n(TTC|HT)\b|(±|\bp[ae]r)\n/,
        );
  });
});
