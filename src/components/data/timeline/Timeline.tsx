import type { CSSProperties, ReactNode } from "react";
import type { Stat } from "@/lib/data-hub";
import type { Reader } from "@/lib/data-reader";
import { labName, labTone } from "@/lib/data-viz";
import { iso } from "../figures";
import { Entries, Filters } from "../live";
import type { Entry, Month } from "./Entries";
import type { Kind, Period } from "./Filters";

/** A word in the margin, beside a release or some days after it. */
export type Aside = { at: string; after?: number; title: string; text: ReactNode };

const DAY = 86_400_000;
/** On a wide screen, in rem: a card with the air under it, then what parts two dates. */
const CARD = 11.5;
const STEP = 3.25;
/** Room above the first card of a month. */
const TOP = 1.9;
/** The least a year takes: its name, then its count under it. */
const LEAST = 17;
/** Up to this many releases, a year is told in the margin, without its large count. */
const FEW = 3;

const vars = (values: Record<string, number>) => values as CSSProperties;
/** What people call a lab, where room is short: Mistral, Qwen. */
const brand = (name: string) => name.replace(/^Alibaba | AI$/g, "");
const time = (date: string) => Date.parse(date) / DAY;

/**
 * Every release in date order: closed models on one side of the spine, open
 * weights on the other. On a wide screen a month is a strip that holds its own
 * releases, so its name in the margin is always theirs; from one release to the
 * next, on either side, the eye only goes down. A month without any has no strip.
 * A quiet year has no months, only its cards. A lab has one colour and one
 * sign, the same as in the filters; a marker is full for a closed model, hollow for
 * open weights. On a phone the same list runs down one side. The filters are plain
 * checkboxes read by the stylesheet, so the whole timeline works from the HTML alone.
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
  /** Where the second of the two periods starts. */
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
    const releases = sorted.filter((s) => iso(s).startsWith(year));
    const month = (day: number) => new Date(day * DAY).getUTCMonth();
    const items = [
      ...releases.map((s) => {
        const i = sorted.indexOf(s);
        return {
          id: s.id,
          right: isOpen(s),
          day: time(iso(s)),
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
            id: at,
            right,
            day: time(iso(r.row(at))) + after,
            entry: { title, text, right, below: Boolean(after) },
          };
        }),
    ].sort((a, b) => a.day - b.day || Number("title" in a.entry) - Number("title" in b.entry));

    const quiet = releases.length <= FEW;
    /** Where each release stands, where each side is free again, and the last release. */
    const at = new Map<string, number>();
    const free = [0, 0];
    let last = 0;
    const end = () => +Math.max(...free).toFixed(2);
    const starts: Omit<Month, "h">[] = [];
    const entries: Entry[] = [];
    for (const { id, right, day, entry } of items) {
      const word = "title" in entry;
      // Only a release opens a month: a word that falls later stays in the one before.
      if (!word && starts.at(-1)?.m !== month(day)) starts.push({ m: month(day), y: end() });
      const side = Number(right);
      const beside = word ? (entry.below ? 0 : at.get(id)!) : at.size && last + STEP;
      const top = +Math.max(starts.at(-1)!.y + TOP, free[side], beside).toFixed(2);
      free[side] = top + CARD;
      if (!word) at.set(id, (last = top));
      entries.push({ ...entry, y: top });
    }
    const months = starts.map(
      ({ m, y }, i): Month => ({ m, y, h: +((starts[i + 1]?.y ?? end()) - y).toFixed(2) }),
    );
    return {
      year,
      releases,
      quiet,
      months: quiet ? undefined : months,
      height: quiet ? Math.max(LEAST, end()) : end(),
      entries,
    };
  });

  const total = (list: Stat[], k: Kind) => list.filter((s) => kind(s) === k).length;

  return (
    <div className="dh-tl">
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
      {years.map(({ year, releases, quiet, months, height, entries }) => {
        const [closed, open] = [total(releases, "closed"), total(releases, "open")];
        const one = releases.length === 1;
        return (
          <section
            key={year}
            className="dh-tl-year"
            data-period={year < recent ? "past" : "recent"}
            data-few={quiet || undefined}
            style={vars({ "--h": height, "--k": releases.length })}
          >
            <h3 className="dh-tl-name">{year}</h3>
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
            <Entries fr={fr} shapes={shapes} months={months} entries={entries} />
          </section>
        );
      })}
    </div>
  );
}
