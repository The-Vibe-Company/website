/**
 * Advance widths of Geist ExtraBold, in thousandths of an em, measured in the
 * browser (canvas `measureText` at 1000px). Accented letters share their base
 * letter's advance, so they are looked up through it.
 */
const ADVANCE: Record<string, number> = {
  A: 750, B: 710, C: 745, D: 723, E: 628, F: 609, G: 751, H: 724, I: 310, J: 637, K: 705, L: 592, M: 927,
  N: 753, O: 788, P: 679, Q: 781, R: 706, S: 695, T: 615, U: 708, V: 751, W: 1038, X: 715, Y: 650, Z: 610,
  a: 609, b: 647, c: 615, d: 647, e: 620, f: 464, g: 647, h: 621, i: 294, j: 355, k: 666, l: 328, m: 907,
  n: 621, o: 633, p: 647, q: 647, r: 440, s: 586, t: 462, u: 618, v: 633, w: 859, x: 671, y: 603, z: 598,
  "0": 703, "1": 470, "2": 665, "3": 662, "4": 670, "5": 686, "6": 638, "7": 551, "8": 684, "9": 643,
  " ": 221, ".": 248, ",": 248, ";": 315, ":": 315, "!": 272, "?": 602, "'": 212, "’": 261, "-": 417,
  "\u2013": 597, "\u2014": 913, "&": 734, "(": 339, ")": 339, "/": 536, "«": 682, "»": 695, '"': 405, "%": 833,
  "+": 574, "@": 981,
};

/** Kerning tightens a heavy line by about 1.8% against the sum of its advances. */
const KERNING = 0.982;

/** Width of `text` set at 1em, in em: what the server sizes the line from. */
export function emWidth(text: string): number {
  let width = 0;
  for (const char of text) {
    width += ADVANCE[char] ?? ADVANCE[char.normalize("NFD")[0]] ?? 600;
  }
  return (width / 1000) * KERNING;
}

/** Lines longer than this, in em, are worth a break when a title may take one. */
const ONE_LINE = 6;

/**
 * Longest line, in em, of a title that takes two lines at most, its tracking
 * included. With that width as its `max-width`, a balanced title breaks where
 * this says it does, and what stands beside it knows where it ends.
 */
export function titleWidth(title: string, trackingEm: number): number {
  const line = (words: string[]) => {
    const text = words.join(" ");
    return emWidth(text) + trackingEm * [...text].length;
  };
  const words = title.split(" ");
  const whole = line(words);
  if (whole <= ONE_LINE) return whole;
  const breaks = words
    .slice(1)
    .map((_, i) => Math.max(line(words.slice(0, i + 1)), line(words.slice(i + 1))));
  return Math.min(whole, ...breaks);
}
