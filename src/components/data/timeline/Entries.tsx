"use client";
import type { CSSProperties, ReactNode } from "react";
import type { ExplorerRow } from "@/lib/data-explorer";
import { calendarDate } from "@/lib/data-format";
import { Glyph } from "../kit/Glyph";

/** Height of a day on a wide screen, in rem. The stylesheet has the same. */
const REM = 0.5;
/** Width of the arm between a marker and its card, in rem. */
const ARM = 5.5;

type Place = {
  /** Day of the year. */
  day: number;
  /** Days its card has moved to leave room for its neighbours. */
  shift: number;
};
export type Release = Place & {
  row: ExplorerRow;
  date: string;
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

/** From the marker, at its date, to a card its neighbours may have moved. */
function Arm({ shift }: { shift: number }) {
  const y = +(shift * REM).toFixed(2);
  return (
    <svg aria-hidden viewBox={`0 -6 ${ARM} 12`}>
      <path d={`M0 0H3.2C4.4 0 4.2 ${y} ${ARM} ${y}`} />
    </svg>
  );
}

/** One year of the timeline: its releases, and a few words beside them. */
export function Entries({
  fr,
  labs,
  entries,
}: {
  fr: boolean;
  labs: { name: string; shape: string }[];
  entries: Entry[];
}) {
  return (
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
        const { row, date, open, lab, day, shift, wait } = entry;
        return (
          <li
            key={row.id}
            className="dh-tl-item"
            data-side={open ? "right" : "left"}
            data-kind={open ? "open" : "closed"}
            data-tone={open ? "twin" : "focus"}
            data-lab={lab}
            style={vars({ "--d": day, "--s": shift, "--w": Math.min(60, wait) })}
          >
            <a className="dh-tl-dot" href={"#" + row.id} tabIndex={-1} aria-hidden>
              <Glyph shape={labs[lab].shape} />
            </a>
            <Arm shift={shift} />
            <div className="dh-tl-card">
              <p className="dh-tl-when">
                <time dateTime={date}>{calendarDate(date, fr)}</time>
                <span>{labs[lab].name}</span>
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
  );
}
