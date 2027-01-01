"use client";
import type { CSSProperties, ReactNode } from "react";
import type { ExplorerRow } from "@/lib/data-explorer";
import { calendarDate, monthNames } from "@/lib/data-format";
import { iso, labTone, short } from "@/lib/data-viz";
import { Glyph } from "../kit/Glyph";

/** Where it stands in its year on a wide screen, in rem. */
type Place = { y: number };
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
/** A month that has a release: its rank from 0, then how tall its strip is, in rem. */
export type Month = Place & { m: number; h: number };

const vars = (values: Record<string, number>) => values as CSSProperties;

/** One year of the timeline: its months, its releases, and a few words beside them. */
export function Entries({
  fr,
  shapes,
  months,
  entries,
}: {
  fr: boolean;
  /** Sign of each lab, by rank. */
  shapes: string[];
  /** Those with a release alone, in order. A quiet year has none. */
  months?: Month[];
  entries: Entry[];
}) {
  return (
    <>
      {months && (
        <ol aria-hidden className="dh-tl-months">
          {months.map(({ m, y, h }) => (
            <li key={m} style={vars({ "--y": y, "--h": h })}>
              <span>{monthNames(fr)[m]}</span>
            </li>
          ))}
        </ol>
      )}
      <ol className="dh-tl-list">
        {entries.map((entry) => {
          if ("title" in entry)
            return (
              <li
                key={entry.title}
                className="dh-tl-aside"
                data-side={entry.right ? "right" : "left"}
                data-below={entry.below ? "" : undefined}
                style={vars({ "--y": entry.y })}
              >
                <svg aria-hidden viewBox="0 0 60 60">
                  <path d="M54 6C30 4 10 20 10 50M3 41l7 10 8-9" />
                </svg>
                <p className="dh-kick">{entry.title}</p>
                <p>{entry.text}</p>
              </li>
            );
          const { row, open, lab, y, wait } = entry;
          const date = iso(row);
          return (
            <li
              key={row.id}
              className="dh-tl-item"
              data-side={open ? "right" : "left"}
              data-kind={open ? "open" : "closed"}
              data-tone={labTone(row.provider)}
              data-lab={lab}
              style={vars({ "--y": y, "--w": Math.min(60, wait) })}
            >
              <a className="dh-tl-dot" href={"#" + row.id} tabIndex={-1} aria-hidden>
                {/* A full point is the sign of OpenAI already: a disc on it would hollow it. */}
                {(open || shapes[lab] !== "circle") && <Glyph shape={shapes[lab]} />}
              </a>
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
