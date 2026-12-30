import type { Stat } from "./data-hub";

const QUOTED = ["label", "model", "figure", "source", "url"] as const;
type Quoted = Pick<Stat, (typeof QUOTED)[number]>;

/**
 * A citation repeats the row it quotes. It crosses to the browser with the names
 * of the fields in place of their text, all but the same for a whole dataset.
 */
export const packCitation = (text: string, row: Quoted) =>
  QUOTED.reduce((out, key) => out.replace(row[key], () => `{${key}}`), text);

/** The citation as published. */
export const citation = (packed: string, row: Quoted) =>
  packed.replace(
    /\{(label|model|figure|source|url)\}/g,
    (_, key: keyof Quoted) => row[key],
  );
