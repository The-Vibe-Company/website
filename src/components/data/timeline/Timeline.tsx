import type { CSSProperties, ReactNode } from "react";
import type { Stat } from "@/lib/data-hub";
import type { Reader } from "@/lib/data-reader";
import { spread } from "@/lib/data-scale";
import { labName, labTone } from "@/lib/data-viz";
import { iso } from "../figures";
import { Entries, Filters } from "../live";
import type { Entry } from "./Entries";
import type { Kind, Period } from "./Filters";

/** A word in the margin, beside a release or some days after it. */
export type Aside = { at: string; after?: number; title: string; text: ReactNode };

const DAY = 86_400_000;
/** Height of a day on a wide screen, in rem, then of a card and of a marker. */
const REM = 0.5;
const CARD = 10;
const MARK = 3;
/** A tightened year: room left around its cards, and the least it takes. */
const AIR = 1.25;
const LEAST = 18;
/** Up to this many releases, a year is told in the margin, without its large count. */
const FEW = 3;

const vars = (values: Record<string, number>) => values as CSSProperties;
/** What people call a lab, where room is short: Mistral, Qwen. */
const brand = (name: string) => name.replace(/^Alibaba | AI$/g, "");
const time = (date: string) => Date.parse(date) / DAY;

/**
 * Every release at its own date: closed models on one side of the spine, open
 * weights on the other. The recent years give every day the same height; those
 * before `recent` are drawn tighter, each as tall as its cards need. Cards that
 * would touch step aside, and so do markers a few days apart: an arm ties both to
 * their exact date. A lab has one colour and one sign, the same as in the filters;
 * a marker is full for a closed model, hollow for open weights. On a phone the
 * same list runs down one side. The filters are plain checkboxes read by the
 * stylesheet, so the whole timeline works from the HTML alone.
 */
export function Timeline({
  r,
  releases,
  isOpen,
  asides,
  recent,
  periods,
  next,
}: {
  r: Reader;
  releases: Stat[];
  isOpen: (s: Stat) => boolean;
  asides: Aside[];
  /** First of the years drawn at full scale. */
  recent: string;
  /** What the reader can choose to see: every year, or one side of `recent`. */
  periods: { key: Period; label: string }[];
  /** Anchor of what follows. */
  next: string;
}) {
  const { t, fr } = r;
  const sorted = [...releases].sort((a, b) => iso(a).localeCompare(iso(b)));
  const kind = (s: Stat): Kind => (isOpen(s) ? "open" : "closed");
  const period = (s: Stat): Period => (iso(s) < recent ? "past" : "recent");

  // Most active first, so the bar opens on the names one looks for.
  const own = (lab: string) => sorted.filter((s) => labName(s.provider) === lab);
  const labs = [...new Set(sorted.map((s) => labName(s.provider)))].sort(
    (a, b) => own(b).length - own(a).length,
  );
  const labOf = (s: Stat) => labs.indexOf(labName(s.provider));
  const shapes = labs.map(r.shape);

  const dates = sorted.map(iso);
  const names = [...new Set(dates.map((date) => date.slice(0, 4)))];
  const years = names.map((year) => {
    const start = time(`${year}-01-01`);
    const days = time(`${Number(year) + 1}-01-01`) - start;
    const releases = sorted.filter((s) => iso(s).startsWith(year));
    const items = [
      ...releases.map((s) => {
        const i = sorted.indexOf(s);
        return {
          right: isOpen(s),
          day: time(iso(s)) - start,
          entry: {
            row: r.sent.get(s.id)!,
            open: isOpen(s),
            lab: labOf(s),
            wait: time(iso(s)) - time(i ? dates[i - 1] : `${names[0]}-01-01`),
          },
        };
      }),
      ...asides
        .filter(({ at }) => iso(r.row(at)).startsWith(year))
        .map(({ at, after = 0, title, text }) => {
          // Beside its release, or further down on the side of its release.
          const right = isOpen(r.row(at)) === Boolean(after);
          return {
            right,
            day: time(iso(r.row(at))) - start + after,
            entry: { title, text, right, below: Boolean(after) },
          };
        }),
    ].sort((a, b) => a.day - b.day || Number("title" in a.entry) - Number("title" in b.entry));

    const sides = [false, true].map((side) => items.filter(({ right }) => right === side));
    const rem =
      year < recent
        ? Math.max(LEAST, AIR * CARD * Math.max(...sides.map((side) => side.length))) / days
        : REM;
    const height = days * rem;
    // Cards stay in their year. Those of the last one may run past it.
    const last = year === names[names.length - 1];
    /** How far each one steps aside, to stand `gap` away from its neighbours. */
    const aside = (sides: (typeof items)[], gap: number, end: number) =>
      new Map(
        sides.flatMap((side) => {
          const at = spread(side.map(({ day }) => day * rem), gap, 0, end);
          return side.map((item, i) => [item, +(at[i] - item.day * rem).toFixed(2)] as const);
        }),
      );
    const shift = aside(sides, CARD, last ? height + CARD : height - CARD);
    const marks = sides.map((side) => side.filter(({ entry }) => !("title" in entry)));
    const nudge = aside(marks, MARK, height);
    const entries = items.map(
      (item): Entry => ({
        ...item.entry,
        day: item.day,
        shift: shift.get(item)!,
        nudge: nudge.get(item) ?? 0,
      }),
    );
    /** How far the last card runs past the year, its neighbours pushing it down. */
    const over = Math.max(0, ...entries.map((e) => e.day * rem + e.shift + CARD - height));
    return { year, days, rem, releases, entries, over };
  });

  const total = (list: Stat[], k: Kind) => list.filter((s) => kind(s) === k).length;

  return (
    <div className="dh-tl" style={vars({ "--over": years[years.length - 1].over })}>
      <Filters
        fr={fr}
        next={next}
        periods={periods}
        kinds={[
          { key: "closed", label: t("Propriétaire", "Proprietary") },
          { key: "open", label: t("Poids ouverts", "Open weights") },
        ]}
        labs={labs.map((name, i) => ({
          name: brand(name),
          shape: shapes[i],
          tone: labTone(name),
        }))}
        releases={sorted.map((s) => [kind(s), labOf(s), period(s)])}
      />
      {years.map(({ year, days, rem, releases, entries }) => {
        const [closed, open] = [total(releases, "closed"), total(releases, "open")];
        const one = releases.length === 1;
        return (
          <section
            key={year}
            className="dh-tl-year"
            data-period={year < recent ? "past" : "recent"}
            data-few={releases.length <= FEW || undefined}
            data-start={`${year}-01-01`}
            data-days={days}
            style={vars({ "--n": days, "--rem": +rem.toFixed(4), "--k": releases.length })}
          >
            <div className="dh-tl-now">
              <h3>{year}</h3>
              <span aria-hidden />
            </div>
            <p className="dh-tl-sum">
              <b>{releases.length}</b>
              <span>
                {one
                  ? t(`sortie retenue en ${year}`, `release listed in ${year}`)
                  : t(`sorties retenues en ${year}`, `releases listed in ${year}`)}
                {closed > 0 && (
                  <small data-kind="closed">
                    {closed} {t(closed === 1 ? "propriétaire" : "propriétaires", "proprietary")}
                  </small>
                )}
                {open > 0 && (
                  <small data-kind="open">
                    {open} {t("à poids ouverts", "with open weights")}
                  </small>
                )}
              </span>
            </p>
            <Entries fr={fr} year={Number(year)} shapes={shapes} entries={entries} />
          </section>
        );
      })}
    </div>
  );
}
