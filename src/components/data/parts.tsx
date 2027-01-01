import { ArchiveLink } from "./ArchiveLink";
import type { ReactNode } from "react";
import { BrandSquare } from "@/components/BrandSquare";
import { amount, calendarDate, type Money } from "@/lib/data-format";
import type { Reader } from "@/lib/data-reader";
import { lastRead } from "@/lib/data-viz";
import type { Quoted } from "./kit/Table";
import { Table, Wake } from "./live";

/** A chapter band of a story, and its entry in the rail. */
export type Section = {
  id: string;
  nav: string;
  body: ReactNode;
  /** What needs the whole screen: it slides over the rail. */
  wide?: ReactNode;
};
export type Kpi = { id: string; value: Split | ReactNode; label: ReactNode };

/** A day, for the reader and for machines, from the same ISO string. */
export function Day({ iso, fr }: { iso: string; fr: boolean }) {
  return <time dateTime={iso}>{calendarDate(iso, fr)}</time>;
}

/** A figure inside a sentence. */
export function N({ children }: { children: ReactNode }) {
  return <span className="dh-n">{children}</span>;
}

type Amount = Partial<Money> & {
  v: number;
  /** What it counts, when it is not money. */
  unit?: string;
  min?: number;
  max?: number;
};
/** A figure and its unit, on the side its language wants. */
export type Split = {
  before?: string;
  number: string;
  after?: string;
  /** The unit touches the number. */
  tight?: boolean;
};

export function split(
  r: Reader,
  { v, unit = "", currency, scale, min = 0, max }: Amount,
): Split {
  if (!currency)
    return { number: r.n(v, min, max), after: unit, tight: !r.fr && /^[%BMx]/.test(unit) };
  const { before, number, gap, after } = amount(v, r.fr, { currency, scale, min, max });
  return { before, number, after, tight: !gap };
}

/** The same, the unit set smaller. Its space is a character, drawn narrower. */
export const Parts = ({ before, number, after, tight }: Split) => (
  <>
    {before && <small data-pre>{before}</small>}
    {number}
    {after && (
      <small data-tight={tight || undefined}>{tight ? after : "\u00a0" + after}</small>
    )}
  </>
);

/** A figure on its own. */
export const Big = ({ r, ...amount }: Amount & { r: Reader }) => (
  <Parts {...split(r, amount)} />
);

/**
 * A day set large, its year smaller. In mono a full stop takes a whole cell, and
 * "déc." would read "déc .": here it keeps to its month.
 */
export function BigDay({ iso, fr }: { iso: string; fr: boolean }) {
  const [, day, mark, year] = /^(.+?)([.,]?) (\d{4})$/.exec(calendarDate(iso, fr))!;
  return (
    <>
      {day}
      {mark && <span className="dh-mark">{mark}</span>} <small data-year>{year}</small>
    </>
  );
}

export const isSplit = (value: Kpi["value"]): value is Split =>
  typeof value === "object" && value !== null && "number" in value;
/** A key figure, whether it splits into a number and a unit or not. */
export const Value = ({ of }: { of: Kpi["value"] }) =>
  isSplit(of) ? <Parts {...of} /> : of;

/** Room a few characters take, in ems of their own size. */
const ems = (text: string) =>
  [...text].reduce(
    (sum, c) =>
      sum +
      (/[.,\s]/.test(c) ? 0.17 : /[M%]/.test(c) ? 0.83 : /[\da-zé]/.test(c) ? 0.56 : 0.7),
    0,
  );
/** Room a figure takes at display size, its unit set at about a third of it. */
export const room = ({ before = "", number, after = "" }: Split) =>
  +(ems(number) + (before || after ? 0.08 + 0.36 * ems(before + after) : 0)).toFixed(2);

/** A name such as GPT-6.3, or a colon and its word, stay on one line. */
export function Whole({ children }: { children: ReactNode }) {
  if (typeof children !== "string") return children;
  return children
    .replaceAll(" :", "\u00a0:")
    .split(/(\S*-\d\S*)/)
    .map((part, i) =>
      i % 2 ? (
        <span key={i} className="dh-whole">
          {part}
        </span>
      ) : (
        part
      ),
    );
}

/** Telemetry strip: large readings, each linked to its row. */
export function Kpis({
  items,
}: {
  items: (Kpi & { href: string; source: string; date?: string })[];
}) {
  return (
    <div
      className="dh-kpis"
      style={{ "--n": items.length } as React.CSSProperties}
    >
      {items.map(({ href, value, label, source, date }) => (
        <div key={href + String(label)} className="dh-kpi">
          <b>
            <Value of={value} />
          </b>
          <p>
            <Whole>{label}</Whole>
          </p>
          <a href={href}>
            {source} {date && <time dateTime={date}>{date}</time>}
          </a>
        </div>
      ))}
    </div>
  );
}

export function Band({ section, paper }: { section: Section; paper: boolean }) {
  return (
    <section
      id={section.id}
      data-surface={paper ? "paper" : undefined}
      className={
        section.id === "studio" ? "dh-band dh-paper dh-stage" : "dh-band"
      }
      aria-labelledby={section.id + "-title"}
    >
      <div aria-hidden className="dh-ruler" />
      <Wake id={section.id}>
        <div className="dh-in">{section.body}</div>
        {section.wide}
      </Wake>
    </section>
  );
}

export function Head({
  id,
  kicker,
  title,
  lede,
  stage,
}: {
  /** Id of the band this title names. */
  id: string;
  kicker: ReactNode;
  title: ReactNode;
  lede?: ReactNode;
  stage?: boolean;
}) {
  return (
    <header className="dh-head" data-stage={stage || undefined}>
      <div>
        <p className="dh-kick">
          <BrandSquare />
          {kicker}
        </p>
        <h2 id={id + "-title"}>{title}</h2>
      </div>
      {lede && <p className="dh-head-lede">{lede}</p>}
    </header>
  );
}

const SHOWN = 4;

/** Publishers behind the given rows, each linked to its page. */
function Sources({ r, ids }: { r: Reader; ids: string[] }) {
  const sources = new Map(
    ids
      .map((id) => r.row(id))
      .flatMap((row) =>
        row.source.split(/\s*;\s*/).map((name, i) => [name, i ? undefined : row] as const),
      )
      .sort((a, b) => Number(Boolean(a[1])) - Number(Boolean(b[1]))),
  );
  const all = [...sources].sort((a, b) => a[0].localeCompare(b[0], "fr"));
  const list = all.length > SHOWN + 1 ? all.slice(0, SHOWN) : all;
  return (
    <span>
      {all.length > 1 ? "Sources" : "Source"}
      {r.t(" : ", ": ")}
      {list.map(([name, row], i) => (
        <span key={name}>
          {i > 0 && ", "}
          {row ? <><a href={row.url}>{name}</a><ArchiveLink row={row} fr={r.fr} /></> : name}
        </span>
      ))}
      {list.length < all.length && (
        <>
          {", "}
          <a href="#method">{r.t("et les autres", "and others")}</a>
        </>
      )}
    </span>
  );
}

export function Fig({
  r,
  plate,
  title,
  lede,
  rows,
  quoted,
  dated,
  note,
  // The page may hold later readings: a chart only answers for its own figures.
  read = rows.length ? lastRead(rows.map(r.row)) : r.data.version,
  children,
}: {
  r: Reader;
  /** Letter of the plate. */
  plate: string;
  title: ReactNode;
  lede?: ReactNode;
  /** Ids of the rows the chart draws, for its table, its sources and its day. */
  rows: string[];
  quoted?: Quoted[];
  /** Its prices stand on their days, which the table then gives. */
  dated?: boolean;
  note?: ReactNode;
  /** Day its figures were last read: by default, the last one of its rows. */
  read?: string;
  children: ReactNode;
}) {
  return (
    <figure className="dh-fig dh-frame">
      <div className="dh-fig-head">
        <p className="dh-kick">
          {r.t("Planche", "Plate")} {plate}
        </p>
        <h3>{title}</h3>
        {lede && <p>{lede}</p>}
      </div>
      <div className="dh-fig-body">{children}</div>
      <Table
        fr={r.fr}
        rows={[...new Set(rows)].map((id) => r.sent.get(id)!)}
        quoted={quoted}
        dated={dated}
      />
      <figcaption>
        <Sources r={r} ids={rows} />
        <span>
          {r.t("Relevé du ", "As of ")}
          <Day iso={read} fr={r.fr} />
        </span>
        {note && <span>{note}</span>}
      </figcaption>
    </figure>
  );
}

/** What the plate says, in two or three short readings. */
export function Reads({
  items,
}: {
  items: [title: string, text: ReactNode][];
}) {
  return (
    <div
      className="dh-reads"
      style={{ "--n": items.length } as React.CSSProperties}
    >
      {items.map(([title, text]) => (
        <div key={title}>
          <h3>{title}</h3>
          <p>{text}</p>
        </div>
      ))}
    </div>
  );
}

/** Rows a shared axis cannot hold, given apart and as published. */
export function Off({
  r,
  why,
  ids,
}: {
  r: Reader;
  why: ReactNode;
  ids: string[];
}) {
  return (
    <section className="dh-off">
      <h4 className="dh-kick">{r.t("Hors échelle", "Off scale")}</h4>
      <p>{why}</p>
      <dl>
        {ids.map(r.row).map((s) => (
          <div key={s.id}>
            <dt>{s.model}</dt>
            <dd>{s.figure}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
