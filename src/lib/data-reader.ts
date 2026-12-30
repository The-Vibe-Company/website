import { explorerRows } from "./data-explorer";
import { DATASETS, type PublicDataset, type Stat } from "./data-hub";
import {
  calendarDate,
  magnitude,
  num,
  percent,
  price,
  type Currency,
} from "./data-format";
import { pick } from "./data-prose";
import { providerShape } from "./data-viz";

type Prose = "figure" | "label" | "note";

const currencyOf = ({ unit }: Stat): Currency =>
  unit.startsWith("EUR") ? "€" : "$";

/**
 * What a story reads a dataset with. Copy and charts ask for a row by id and
 * never hold a figure themselves: a missing row or a reworded sentence stops
 * the build instead of shipping a stale number.
 */
export function reader(data: PublicDataset) {
  const fr = data.locale === "fr";
  const key = Object.keys(DATASETS).find((id) =>
    Object.values(DATASETS[id]).some((d) => d.slug === data.slug),
  )!;
  const index = (chapters: { stats: Stat[] }[]) =>
    new Map(chapters.flatMap((c) => c.stats).map((s) => [s.id, s]));
  const local = index(data.chapters);
  const french = index(DATASETS[key].fr.chapters);
  const find = (map: Map<string, Stat>, id: string) => {
    const stat = map.get(id);
    if (!stat) throw new Error(`Unknown row: ${id}`);
    return stat;
  };
  const row = (id: string) => find(local, id);
  const chapterAt = (id: string) =>
    DATASETS[key].fr.chapters.findIndex((c) => c.id === id);
  /** A chapter by its French id: ids are translated, their order is not. */
  const chapter = (id: string) => {
    const at = chapterAt(id);
    if (at < 0) throw new Error(`Unknown chapter: ${id}`);
    return data.chapters[at];
  };

  return {
    /** The dataset, by the name it has in DATASETS. */
    key,
    fr,
    data,
    t: <T,>(french: T, english: T) => (fr ? french : english),
    row,
    /**
     * The rows as the browser gets them, by id. The tables of a page share these
     * very objects, so React writes each one into the page once.
     */
    sent: new Map(explorerRows(data).map((row) => [row.id, row])),
    chapter,
    /** Anchor of a band: a chapter goes by its id in the language of the page. */
    anchor: (id: string) => (chapterAt(id) < 0 ? id : chapter(id).id),
    rows: (id: string) => chapter(id).stats as Stat[],
    /** The main value of a row, which must exist. */
    value: (id: string, field: "valueInput" | "valueOutput" = "valueInput") => {
      const v = row(id)[field];
      if (typeof v !== "number") throw new Error(`No ${field} on ${id}`);
      return v;
    },
    /**
     * Figures written in a sentence of a row, read in the French file. A plan
     * whose price changes with the language also gives its English wording: each
     * page then reads its own file.
     */
    read: (id: string, field: Prose, template: string, english?: string) =>
      english && !fr
        ? pick(row(id)[field], english, "en")
        : pick(find(french, id)[field], template),
    /** Figures written in the introduction, read in the French file. */
    readIntro: (template: string) => pick(DATASETS[key].fr.intro, template),
    n: (v: number, min = 0, max?: number) => num(v, fr, min, max),
    usd: (v: number, min = 2, max?: number) => price(v, fr, { min, max }),
    eur: (v: number, min = 0, max?: number) =>
      price(v, fr, { min, max, sign: "€" }),
    /** The currency a row is priced in, as its unit says. */
    sign: (id: string) => currencyOf(row(id)),
    /** A price of a row, in the currency of that row: "23 €", "$20". */
    paid: (id: string, v: number) =>
      price(v, fr, { min: 0, max: 2, sign: currencyOf(row(id)) }),
    /** An amount in millions or billions: "200 Md€", "€200B". */
    sum: (v: number, sign: Currency, scale: "M" | "B", max = 1) =>
      price(v, fr, { min: 0, max, sign, suffix: magnitude(scale, fr) }),
    pct: (v: number, min = 0, max?: number) => percent(v, fr, min, max),
    date: (iso: string) => calendarDate(iso, fr),
    shape: providerShape,
  };
}

export type Reader = ReturnType<typeof reader>;
