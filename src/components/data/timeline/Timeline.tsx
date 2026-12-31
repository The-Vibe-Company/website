import type { CSSProperties, ReactNode } from "react";
import { monthNames } from "@/lib/data-format";
import type { Stat } from "@/lib/data-hub";
import type { Reader } from "@/lib/data-reader";
import { spread } from "@/lib/data-scale";
import { iso, short } from "../figures";
import { Entries, Filters } from "../live";
import type { Entry } from "./Entries";
import type { Kind } from "./Filters";

/** A word in the margin, beside a release or some days after it. */
export type Aside = { at: string; after?: number; title: string; text: ReactNode };

const DAY = 86_400_000;
/** Days a card takes up on a wide screen. */
const ROOM = 20;

const vars = (values: Record<string, number>) => values as CSSProperties;
/** What people call a lab, where room is short: Google, Mistral, Qwen. */
const brand = (name: string) => name.replace(/^Alibaba | (DeepMind|AI)$/g, "");
const time = (date: string) => Date.parse(date) / DAY;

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
  const labOf = (s: Stat) => labs.findIndex((lab) => lab.provider === s.provider);

  // Days are counted from the first year here, then from each year.
  const items = [
    ...sorted.map((s, i) => ({
      right: isOpen(s),
      day: time(iso(s)) - begin,
      entry: {
        row: r.sent.get(s.id)!,
        date: iso(s),
        open: isOpen(s),
        lab: labOf(s),
        wait: time(iso(s)) - (i ? time(iso(sorted[i - 1])) : begin),
      },
    })),
    ...asides.map(({ at, after = 0, title, text }) => {
      // Beside its release, or further down on the side of its release.
      const right = isOpen(r.row(at)) === Boolean(after);
      return {
        right,
        day: time(iso(r.row(at))) - begin + after,
        entry: { title, text, right, below: Boolean(after) },
      };
    }),
  ].sort((a, b) => a.day - b.day || Number("title" in a.entry) - Number("title" in b.entry));
  const shift = new Map(
    [false, true].flatMap((side) => {
      const own = items.filter((item) => item.right === side);
      const at = spread(own.map(({ day }) => day), ROOM, 0, span + ROOM);
      return own.map((item, i) => [item, at[i] - item.day] as const);
    }),
  );

  /** Days the last card runs past the last year, its neighbours pushing it down. */
  const over = Math.max(0, ...items.map((item) => item.day + shift.get(item)! + ROOM - span));

  const kind = (s: Stat): Kind => (isOpen(s) ? "open" : "closed");
  const total = (list: Stat[], k: Kind) => list.filter((s) => kind(s) === k).length;

  return (
    <div className="dh-tl" style={vars({ "--over": over })}>
      <Filters
        fr={fr}
        next={next}
        kinds={[
          { key: "closed", label: t("Propriétaire", "Proprietary"), count: total(sorted, "closed") },
          { key: "open", label: t("Poids ouverts", "Open weights"), count: total(sorted, "open") },
        ]}
        labs={labs.map(({ name, shape }) => ({ name: brand(name), shape }))}
        releases={sorted.map((s) => [kind(s), labOf(s)])}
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
            style={vars({ "--n": days, "--k": own.length })}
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
            <Entries
              fr={fr}
              labs={labs.map(({ name, shape }) => ({ name, shape }))}
              entries={items
                .filter(({ day }) => day >= from && day < from + days)
                .map((item): Entry => ({
                  ...item.entry,
                  day: item.day - from,
                  shift: shift.get(item)!,
                }))}
            />
          </section>
        );
      })}
    </div>
  );
}
