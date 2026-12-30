import type { ReactNode } from "react";
import { BrandSquare } from "@/components/BrandSquare";
import { calendarDate, magnitude } from "@/lib/data-format";
import type { Reader } from "@/lib/data-reader";

/** A chapter band of a story, and its entry in the rail. */
export type Section = {
  id: string;
  nav: string;
  surface?: "paper";
  body: ReactNode;
  /** What needs the whole screen: it slides over the rail. */
  wide?: ReactNode;
};
export type Kpi = { id: string; value: ReactNode; label: ReactNode };

/** A day, for the reader and for machines, from the same ISO string. */
export function Day({ iso, fr }: { iso: string; fr: boolean }) {
  return <time dateTime={iso}>{calendarDate(iso, fr)}</time>;
}

/** A figure inside a sentence. */
export function N({ children }: { children: ReactNode }) {
  return <span className="dh-n">{children}</span>;
}

/** A figure on its own, its unit set smaller on the side its language wants. */
export function Big({
  r,
  v,
  unit = "",
  scale,
  min,
  max,
}: {
  r: Reader;
  v: number;
  unit?: string;
  /** Millions or billions of the unit. */
  scale?: "M" | "B";
  min?: number;
  max?: number;
}) {
  const before = !r.fr && (unit === "$" || unit === "€");
  const after = (scale ? magnitude(scale, r.fr) : "") + (before ? "" : unit);
  return (
    <>
      {before && <small data-pre>{unit}</small>}
      {r.n(v, min, max)}
      {after && (
        <small data-tight={(!r.fr && /^[%BMx]/.test(after)) || undefined}>
          {after}
        </small>
      )}
    </>
  );
}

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
          <b>{value}</b>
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

export function Band({ section }: { section: Section }) {
  return (
    <section
      id={section.id}
      data-surface={section.surface}
      className={
        section.id === "studio" ? "dh-band dh-paper dh-stage" : "dh-band"
      }
      aria-labelledby={section.id + "-title"}
    >
      <div aria-hidden className="dh-ruler" />
      <div className="dh-in">{section.body}</div>
      {section.wide}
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

/** Title and description of a chapter, named by its French id. */
export function ChapterHead({
  r,
  id,
  kicker,
}: {
  r: Reader;
  id: string;
  kicker: ReactNode;
}) {
  const chapter = r.chapter(id);
  return (
    <Head
      id={chapter.id}
      kicker={kicker}
      title={chapter.question}
      lede={chapter.description}
    />
  );
}

const SHOWN = 4;

/** Publishers behind the given rows, each linked to its page. */
function Sources({ r, ids }: { r: Reader; ids: string[] }) {
  const sources = new Map(
    ids
      .map((id) => r.row(id))
      .flatMap(({ source, url }) =>
        source.split(/\s*;\s*/).map((name, i) => [name, i ? "" : url] as const),
      )
      .sort((a, b) => Number(Boolean(a[1])) - Number(Boolean(b[1]))),
  );
  const all = [...sources].sort((a, b) => a[0].localeCompare(b[0], "fr"));
  const list = all.length > SHOWN + 1 ? all.slice(0, SHOWN) : all;
  return (
    <span>
      {all.length > 1 ? "Sources" : "Source"}
      {r.t(" : ", ": ")}
      {list.map(([name, url], i) => (
        <span key={name}>
          {i > 0 && ", "}
          {url ? <a href={url}>{name}</a> : name}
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
  note,
  children,
}: {
  r: Reader;
  /** Letter of the plate. */
  plate: string;
  title: ReactNode;
  lede?: ReactNode;
  /** Ids of the rows the chart draws, for its sources. */
  rows: string[];
  note?: ReactNode;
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
      <figcaption>
        <Sources r={r} ids={rows} />
        <span>
          {r.t("Relevé du ", "As of ")}
          <Day iso={r.data.version} fr={r.fr} />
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
