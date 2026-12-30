import type { CSSProperties, ReactNode } from "react";
import { monthNames } from "@/lib/data-format";
import type { Stat } from "@/lib/data-hub";
import type { Reader } from "@/lib/data-reader";
import { spread } from "@/lib/data-scale";
import { iso, short } from "../figures";
import { Glyph } from "../kit/Glyph";
import { Filters } from "../live";
import type { Kind } from "./Filters";

/** A word in the margin, beside a release. */
export type Aside = { at: string; after?: number; title: string; text: ReactNode };

const DAY = 86_400_000;
/** Height of a day on a wide screen, in rem. The stylesheet has the same. */
const REM = 0.5;
/** Days a card takes up on that scale. */
const ROOM = 20;
/** Width of the arm between a marker and its card, in rem. */
const ARM = 5.5;

const vars = (values: Record<string, number>) => values as CSSProperties;
/** What people call a lab, where room is short: Google, Mistral, Qwen. */
const brand = (name: string) => name.replace(/^Alibaba | (DeepMind|AI)$/g, "");
const time = (date: string) => Date.parse(date) / DAY;

/** From the marker, at its date, to a card its neighbours may have moved. */
function Arm({ shift }: { shift: number }) {
  const y = +(shift * REM).toFixed(2);
  return (
    <svg aria-hidden viewBox={`0 -6 ${ARM} 12`}>
      <path d={`M0 0H3.2C4.4 0 4.2 ${y} ${ARM} ${y}`} />
    </svg>
  );
}

/**
 * Every release at its own date, on a scale of a day: closed models on one side
 * of the spine, open weights on the other. Cards that would touch step aside
 * and keep an arm to their date; markers never move. On a phone the same list
 * runs down one side. The filters are plain checkboxes read by the stylesheet,
 * so the whole timeline works from the HTML alone.
 */
export function Timeline({
  r,
  releases,
  isOpen,
  asides,
  next,
}: {
  r: Reader;
  releases: Stat[];
  isOpen: (s: Stat) => boolean;
  asides: Aside[];
  /** Anchor of what follows. */
  next: string;
}) {
  const { t, fr } = r;
  const sorted = [...releases].sort((a, b) => iso(a).localeCompare(iso(b)));
  const years = [...new Set(sorted.map((s) => iso(s).slice(0, 4)))].map((year) => {
    const start = time(`${year}-01-01`);
    return { year, start, days: time(`${Number(year) + 1}-01-01`) - start };
  });
  const begin = years[0].start;
  const span = years.reduce((sum, { days }) => sum + days, 0);

  // Most active first, so the bar opens on the names one looks for.
  const labs = [...new Set(sorted.map((s) => s.provider))]
    .map((name) => ({
      name: short(name),
      provider: name,
      shape: r.shape(name),
      count: sorted.filter((s) => s.provider === name).length,
    }))
    .sort((a, b) => b.count - a.count);

  const items = [
    ...sorted.map((s) => ({
      s,
      aside: undefined as Aside | undefined,
      right: isOpen(s),
      day: time(iso(s)) - begin,
    })),
    ...asides.map((aside) => {
      const s = r.row(aside.at);
      return {
        s,
        aside,
        // Beside its release, or further down on the side of its release.
        right: isOpen(s) === Boolean(aside.after),
        day: time(iso(s)) - begin + (aside.after ?? 0),
      };
    }),
  ].sort((a, b) => a.day - b.day || Number(Boolean(a.aside)) - Number(Boolean(b.aside)));
  const placed = [false, true].flatMap((side) => {
    const own = items.filter((item) => item.right === side);
    const at = spread(own.map(({ day }) => day), ROOM, 0, span + ROOM);
    return own.map((item, i) => [item, at[i] - item.day] as const);
  });
  const shift = new Map(placed);

  const kind = (s: Stat): Kind => (isOpen(s) ? "open" : "closed");
  const total = (list: Stat[], k: Kind) => list.filter((s) => kind(s) === k).length;
  let previous = begin;

  return (
    <div className="dh-tl">
      <Filters
        fr={fr}
        next={next}
        kinds={[
          { key: "closed", label: t("Propriétaire", "Proprietary"), count: total(sorted, "closed") },
          { key: "open", label: t("Poids ouverts", "Open weights"), count: total(sorted, "open") },
        ]}
        labs={labs.map(({ name, shape }) => ({ name: brand(name), shape }))}
        releases={sorted.map((s) => [
          kind(s),
          labs.findIndex((lab) => lab.provider === s.provider),
        ])}
      />
      {years.map(({ year, start, days }) => {
        const own = sorted.filter((s) => iso(s).startsWith(year));
        const from = start - begin;
        return (
          <section
            key={year}
            className="dh-tl-year"
            data-start={`${year}-01-01`}
            data-days={days}
            style={vars({ "--n": days })}
          >
            <div className="dh-tl-now">
              <h3>{year}</h3>
              <span aria-hidden />
            </div>
            <p className="dh-tl-sum">
              <b>{own.length}</b>
              <span>
                {t(`sorties retenues en ${year}`, `releases listed in ${year}`)}
                <small data-tone="focus">
                  {total(own, "closed")} {t("propriétaires", "proprietary")}
                </small>
                <small data-tone="twin">
                  {total(own, "open")} {t("à poids ouverts", "with open weights")}
                </small>
              </span>
            </p>
            <ol aria-hidden className="dh-tl-months">
              {monthNames(fr).map((name, m) => (
                <li
                  key={name}
                  style={vars({ "--d": Date.UTC(Number(year), m, 1) / DAY - start })}
                >
                  {name}
                </li>
              ))}
            </ol>
            <ol className="dh-tl-list">
              {items
                .filter(({ day }) => day >= from && day < from + days)
                .map((item) => {
                  const { s, aside, right, day } = item;
                  const side = right ? "right" : "left";
                  if (aside)
                    return (
                      <li
                        key={aside.title}
                        className="dh-tl-aside"
                        data-side={side}
                        data-below={aside.after ? "" : undefined}
                        style={vars({ "--d": day - from, "--s": shift.get(item)! })}
                      >
                        <svg aria-hidden viewBox="0 0 60 60">
                          <path d="M54 6C30 4 10 20 10 50M3 41l7 10 8-9" />
                        </svg>
                        <p className="dh-kick">{aside.title}</p>
                        <p>{aside.text}</p>
                      </li>
                    );
                  const date = iso(s);
                  const wait = day + begin - previous;
                  previous = day + begin;
                  return (
                    <li
                      key={s.id}
                      className="dh-tl-item"
                      data-side={side}
                      data-kind={kind(s)}
                      data-tone={right ? "twin" : "focus"}
                      data-lab={labs.findIndex((lab) => lab.provider === s.provider)}
                      style={vars({
                        "--d": day - from,
                        "--s": shift.get(item)!,
                        "--w": Math.min(60, wait),
                      })}
                    >
                      <a className="dh-tl-dot" href={"#" + s.id} tabIndex={-1} aria-hidden>
                        <Glyph shape={r.shape(s.provider)} />
                      </a>
                      <Arm shift={shift.get(item)!} />
                      <div className="dh-tl-card">
                        <p className="dh-tl-when">
                          <time dateTime={date}>{r.date(date)}</time>
                          <span>{short(s.provider)}</span>
                        </p>
                        <h4>{s.model}</h4>
                        <p>{s.label}</p>
                        <a href={"#" + s.id}>
                          {s.source} <time dateTime={s.checkedAt}>{s.checkedAt}</time>
                        </a>
                      </div>
                    </li>
                  );
                })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
