"use client";
import type { CSSProperties, ReactNode } from "react";
import type { ExplorerRow } from "@/lib/data-explorer";
import { calendarDate, monthNames } from "@/lib/data-format";
import { iso, labTone, short } from "@/lib/data-viz";
import { Glyph } from "../kit/Glyph";

const DAY = 86_400_000;
/** Width of the arm between a marker and its card, in rem. */
const ARM = 5.5;

type Place = {
  /** Day of the year. */
  day: number;
  /** How far its card has moved to leave room for its neighbours, in rem. */
  shift: number;
  /** The same for its marker. */
  nudge: number;
};
export type Release = Place & {
  row: ExplorerRow;
  open: boolean;
  /** Rank of its lab in the filters. */
  lab: number;
  /** Days since the release before it. */
  wait: number;
};
/** A word in the margin, beside a release or further down. */
export type Aside = Place & { title: string; text: ReactNode; right: boolean; below: boolean };
export type Entry = Release | Aside;

const vars = (values: Record<string, number>) => values as CSSProperties;

/** From its date on the spine, through the marker, to the card: neighbours may have moved both. */
function Arm({ nudge, shift }: { nudge: number; shift: number }) {
  return (
    <svg aria-hidden viewBox={`0 -6 ${ARM} 12`}>
      <path d={`M0 0L1.9 ${nudge}H3.2C4.4 ${nudge} 4.2 ${shift} ${ARM} ${shift}`} />
    </svg>
  );
}

/** One year of the timeline: its months, its releases, and a few words beside them. */
export function Entries({
  fr,
  year,
  shapes,
  entries,
}: {
  fr: boolean;
  year: number;
  /** Sign of each lab, by rank. */
  shapes: string[];
  entries: Entry[];
}) {
  return (
    <>
      <ol aria-hidden className="dh-tl-months">
        {monthNames(fr).map((name, m) => (
          <li
            key={name}
            style={vars({ "--d": (Date.UTC(year, m, 1) - Date.UTC(year, 0, 1)) / DAY })}
          >
            {name}
          </li>
        ))}
      </ol>
      <ol className="dh-tl-list">
        {entries.map((entry) => {
          if ("title" in entry)
            return (
              <li
                key={entry.title}
                className="dh-tl-aside"
                data-side={entry.right ? "right" : "left"}
                data-below={entry.below ? "" : undefined}
                style={vars({ "--d": entry.day, "--s": entry.shift })}
              >
                <svg aria-hidden viewBox="0 0 60 60">
                  <path d="M54 6C30 4 10 20 10 50M3 41l7 10 8-9" />
                </svg>
                <p className="dh-kick">{entry.title}</p>
                <p>{entry.text}</p>
              </li>
            );
          const { row, open, lab, day, shift, nudge, wait } = entry;
          const date = iso(row);
          return (
            <li
              key={row.id}
              className="dh-tl-item"
              data-side={open ? "right" : "left"}
              data-kind={open ? "open" : "closed"}
              data-tone={labTone(row.provider)}
              data-lab={lab}
              style={vars({ "--d": day, "--m": nudge, "--s": shift, "--w": Math.min(60, wait) })}
            >
              <a className="dh-tl-dot" href={"#" + row.id} tabIndex={-1} aria-hidden>
                {/* A full point is the sign of OpenAI already: a disc on it would hollow it. */}
                {(open || shapes[lab] !== "circle") && <Glyph shape={shapes[lab]} />}
              </a>
              <Arm nudge={nudge} shift={shift} />
              <div className="dh-tl-card">
                <p className="dh-tl-when">
                  <time dateTime={date}>{calendarDate(date, fr)}</time>
                  <span>{short(row.provider)}</span>
                </p>
                <h4>{row.model}</h4>
                <p>{row.label}</p>
                <a href={"#" + row.id}>
                  {row.source} <time dateTime={row.checkedAt}>{row.checkedAt}</time>
                </a>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
