/*
 * A reading of the hub dial, set inside its disc. The lines follow the circle,
 * short at the top and at the foot, long in the middle: a disc then holds a third
 * more text than the square inside it, enough for the longest row of the files on
 * the smallest phone. A text is never cut. When it is long it takes more lines,
 * then a smaller size.
 *
 * Nothing here knows the page: the caller measures the words in its own fonts.
 */

/** How a part of a reading is set, in ems. The page draws it as it is measured. */
export const TYPE = {
  figure: { mono: true, weight: 500, leading: 1.08, tracking: -0.07, spacing: -0.25 },
  label: { mono: false, weight: 400, leading: 1.25, tracking: 0, spacing: 0 },
  link: { mono: false, weight: 400, leading: 1.25, tracking: 0, spacing: 0 },
};
export type Part = keyof typeof TYPE;
/** Widths of some words at a size, in px. */
export type Measure = (part: Part, words: string[], size: number) => number[];
export type Setting = {
  part: Part;
  size: number;
  lines: string[];
  /** Room over it, in px. */
  over: number;
};

/** Sizes of a label, in px: the best on a phone and on a wide screen, the least of all. */
const [BEST, LARGE, FINE, STEP] = [14, 16, 12.5, 0.5];
export const LEAST = 10;
/** Size of a link, and room for the arrow after it, in px. */
const LINK = 12;
export const ARROW = { size: 14, gap: 4 };
/** Room over a label and over a link, in ems of the label. */
const GAP = 0.4;
/** Up to this many characters, a figure stays on one line. */
const SHORT = 9;

/** Sizes of a figure next to that of its label. The shorter it is, the larger. */
function ratios({ length }: string) {
  const most = length > 34 ? 1.25 : length > 18 ? 1.6 : length > SHORT ? 2 : 3;
  return [1, 0.87, 0.75, 0.63].map((share) => share * most).filter((ratio) => ratio >= 1.2);
}

/**
 * Sizes to try, the first that fits wins. A figure gives way before its label gets
 * smaller than `FINE`. Under `LEAST` a text would still show whole, but no row of
 * the files comes to that on a screen of 320px: the tests see to it.
 */
function* sizes(figure: string, radius: number) {
  const best = Math.min(LARGE, Math.max(BEST, Math.round(radius / 5.25) / 2));
  for (const ratio of ratios(figure))
    for (let size = best; size >= FINE; size -= STEP) yield { size, ratio };
  for (let size = FINE - STEP; size >= LEAST / 2; size -= STEP)
    for (const ratio of ratios(figure)) yield { size, ratio };
}

/**
 * Share of the disc a reading may fill: the largest sizes keep some air around
 * them, the small ones, which only the long texts take, use all there is.
 */
const share = (size: number) => Math.min(1, 1 - (size - 11) * 0.04);

/** Spaces a line never ends on: what stands on both sides of them reads as one. */
const TIES = [
  / (?=[:/])/g, // "Fable 5.2 :", "8,00 $ /"
  /(?<=\d) (?=\d{3}\b)/g, // "1 563"
  / (?=(?:Md?)?[%$€](?!\d))/g, // "8,00 $", "200 Md€", "1 milliard $"
  /(?<=±) /g, // "± 2,9 %"
  /(?<=\d) (?=\p{L}{3})/gu, // "21 décembre", "62 points"
  /(?<=\p{Lu}\p{L}{2,}) (?=\d{1,2},)/gu, // "December 21,"
  /(?<=[\d%$€]) (?=\(|TTC|HT)/g, // "219,99 € (20x)", "23 € TTC"
  /(?<=\bp[ae]r) /g, // "par mois", "per month"
];
const words = (text: string) =>
  TIES.reduce((tied, space) => tied.replace(space, "\u00a0"), text).split(" ");

type Row = { part: Part; size: number; words: string[]; widths: number[]; space: number };

/** Words on lines of the given lengths, as many as each may hold: none may be left. */
function flow({ words, widths, space }: Row, lengths: number[]) {
  const lines: string[] = [];
  let at = 0;
  for (const length of lengths) {
    const from = at;
    for (let used = 0; at < words.length; at++) {
      used += widths[at] + (at > from ? space : 0);
      if (used > length) break;
    }
    if (at === from) return null;
    lines.push(words.slice(from, at).join(" "));
  }
  return at === words.length ? lines : null;
}

/** The least number, up to `most`, that `lay` still finds lines for, and these lines. */
function least<T>(most: number, lay: (value: number) => T | null) {
  let lines = lay(most);
  if (!lines) return null;
  let [low, high] = [0, most];
  while (high - low > 0.5) {
    const middle = (low + high) / 2;
    const tighter = lay(middle);
    if (tighter) [high, lines] = [middle, tighter];
    else low = middle;
  }
  return { value: high, lines };
}

const pitch = ({ part, size }: Row) => size * TYPE[part].leading;
const height = (rows: Row[], counts: number[], gap: number) =>
  rows.reduce((sum, row, k) => sum + pitch(row) * counts[k] + (k ? gap : 0), 0);

/**
 * How long each line may be, by the radius of the circle. The parts are stacked
 * around the centre of the disc: a line knows how far its corners stand from it.
 */
function chords(rows: Row[], counts: number[], gap: number) {
  let top = -height(rows, counts, gap) / 2;
  const far = rows.map((row, k) => {
    const middles = Array.from({ length: counts[k] }, (_, i) => top + (i + 0.5) * pitch(row));
    top += counts[k] * pitch(row) + gap;
    return middles.map((y) => Math.abs(y) + row.size / 2);
  });
  return (radius: number) =>
    far.map((lines) => lines.map((y) => 2 * Math.sqrt(Math.max(0, radius ** 2 - y ** 2))));
}

/**
 * A reading at the largest size that fits a disc, each part with its lines. Of
 * all the ways to break it at that size, the roundest one: the farthest from the
 * edge.
 */
export function inDisc(
  reading: { figure: string; label: string; link?: string },
  radius: number,
  measure: Measure,
): Setting[] | null {
  const row = (part: Part, words: string[], size: number, extra = 0): Row => {
    const [space, ...widths] = measure(part, [" ", ...words], size);
    return { part, size, words, space, widths: widths.map((width) => width + extra) };
  };
  const figure =
    reading.figure.length > SHORT
      ? words(reading.figure)
      : [reading.figure.replaceAll(" ", "\u00a0")];
  const label = words(reading.label);
  for (const { size, ratio } of sizes(reading.figure, radius)) {
    const gap = size * GAP;
    const rows = [
      row("figure", figure, size * ratio),
      row("label", label, size),
      ...(reading.link ? [row("link", [reading.link], LINK, ARROW.gap + ARROW.size)] : []),
    ];
    let reach = radius * share(size);
    let lengths: number[][] | undefined;
    for (let f = 1; f <= figure.length; f++)
      for (let l = 1; l <= label.length; l++) {
        if (height(rows, [f, l, 1], gap) > 2 * reach) break;
        const within = chords(rows, [f, l, 1], gap);
        const round = least(reach, (circle) => {
          const own = within(circle);
          return rows.every((row, k) => flow(row, own[k])) || null;
        });
        if (round) [reach, lengths] = [round.value, within(round.value)];
      }
    if (lengths)
      return rows.map((row, k) => {
        // Lines as even as the circle lets them: no word is left alone on the last one.
        const even = least(2 * reach, (width) =>
          flow(row, lengths[k].map((length) => Math.min(length, width))),
        )!;
        return { part: row.part, size: row.size, lines: even.lines, over: k ? gap : 0 };
      });
  }
  return null;
}
