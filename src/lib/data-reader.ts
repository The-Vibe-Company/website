import { explorerRows } from "./data-explorer";
import { DATASETS, type PublicDataset, type Stat } from "./data-hub";
import {
  calendarDate,
  currencyOf,
  moneyOf,
  num,
  percent,
  price,
  type Money,
} from "./data-format";
import { pick } from "./data-prose";
import { providerShape } from "./data-viz";

type Prose = "figure" | "label" | "note";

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
    /** Figures written in a sentence of a row, read in the French file. */
    read: (id: string, field: Prose, template: string) =>
      pick(find(french, id)[field], template),
    /** Figures written in the introduction, read in the French file. */
    readIntro: (template: string) => pick(DATASETS[key].fr.intro, template),
    n: (v: number, min = 0, max?: number) => num(v, fr, min, max),
    /**
     * The currency of the rows, as their `unit` names it. Those of one chart must
     * share it; with no id, all the amounts of the dataset.
     */
    currency: (...ids: (string | Stat)[]) => {
      const units = ids.length
        ? ids.map((id) => (typeof id === "string" ? row(id) : id).unit)
        : [...local.values()].map(({ unit }) => unit).filter(moneyOf);
      return currencyOf(...units);
    },
    /** How a row counts its amount: its currency, by the million or the billion. */
    money: (id: string): Money => {
      const money = moneyOf(row(id).unit);
      if (!money) throw new Error(`No amount on ${id}`);
      return money;
    },
    /** "8,00 $" in French, "$8.00" in English; "200 Md€", "€200B" by the billion. */
    price: (v: number, money: Money, min = 2, max?: number) =>
      price(v, fr, { ...money, min, max }),
    pct: (v: number, min = 0, max?: number) => percent(v, fr, min, max),
    date: (iso: string) => calendarDate(iso, fr),
    shape: providerShape,
  };
}

export type Reader = ReturnType<typeof reader>;
