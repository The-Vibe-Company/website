"use client";
import { useId, type CSSProperties } from "react";
import { Glyph, Tip, describe, useMarks, type TipData } from "./core";
import { nearest } from "./plot";

export type Day = {
  id: string;
  /** ISO date. */
  date: string;
  name: string;
  shape?: string;
  tone?: "focus" | "twin";
  tip: TipData;
};

const DAY = 86_400_000;
/** Width the flags are laid out for; a phone hides them and keeps the days. */
const WIDTH = 1040;
const CHAR = 6.8;

/**
 * Stacks the flags from right to left: a name rises above the poles it would
 * run across, and keeps out of the way of the names already set.
 */
function flags<T extends { day: Day; x: number }>(days: T[]) {
  const set: (T & { level: number; flip: boolean; pole: number; from: number; to: number })[] = [];
  for (const item of [...days].reverse()) {
    const pole = (item.x / 100) * WIDTH;
    const width = item.day.name.length * CHAR + 26;
    const flip = pole + width > WIDTH;
    const [from, to] = flip ? [pole - width, pole + 8] : [pole - 8, pole + width];
    const floor = Math.max(
      -1,
      ...set.filter((f) => f.pole > from && f.pole < to).map((f) => f.level),
    );
    const levels = Array.from({ length: days.length + 1 }, (_, i) => floor + 1 + i);
    const free = levels.filter(
      (level) =>
        !set.some((f) => f.level === level && f.from < to && from < f.to),
    );
    const level =
      free.find(
        (l) => !set.some((f) => f.level <= l && pole > f.from && pole < f.to),
      ) ?? free[0];
    set.push({ ...item, level, flip, pole, from, to });
  }
  return set.reverse();
}

/**
 * A year, one square per day, a column per week. The days that matter are lit
 * and carry a flag, so a burst of them shows before a word is read.
 */
export function Calendar({
  fr,
  label,
  year,
  days,
}: {
  fr: boolean;
  label: string;
  year: number;
  days: Day[];
}) {
  const id = useId();
  const start = Date.UTC(year, 0, 1);
  // Weeks start on a Monday.
  const lead = (new Date(start).getUTCDay() + 6) % 7;
  const length = Math.round((Date.UTC(year + 1, 0, 1) - start) / DAY);
  const cols = Math.ceil((lead + length) / 7);
  const tail = (lead + length) % 7 || 7;
  const slot = (time: number) => lead + Math.round((time - start) / DAY);

  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const placed = flags(
    sorted.map((day) => {
      const at = slot(Date.parse(day.date));
      const [col, row] = [Math.floor(at / 7), at % 7];
      return {
        day,
        x: (100 * (col + 0.5)) / cols,
        y: 100 - (100 * (row + 0.5)) / 7,
      };
    }),
  );
  const marks = useMarks(sorted.map((day) => day.id));
  const active = placed.find(({ day }) => day.id === marks.active);
  const months = Array.from({ length: 12 }, (_, m) => {
    const time = Date.UTC(year, m, 1);
    return {
      name: new Date(time).toLocaleDateString(fr ? "fr" : "en", {
        month: "short",
        timeZone: "UTC",
      }),
      at: (100 * Math.ceil(slot(time) / 7)) / cols,
    };
  });
  const points = placed.map(({ day, x, y }) => ({ id: day.id, x, y }));

  return (
    <div
      className="dh-year"
      style={
        {
          "--levels": Math.max(...placed.map((flag) => flag.level)) + 1,
          "--cols": cols,
        } as CSSProperties
      }
    >
      <div
        {...marks.group}
        role="group"
        aria-label={label}
        className="dh-year-box"
        onPointerMove={(e) => {
          if (e.pointerType === "mouse") marks.setActive(nearest(e, points));
        }}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") marks.setActive(nearest(e, points));
        }}
      >
        <svg aria-hidden viewBox={`0 0 ${cols} 7`}>
          <defs>
            <pattern id={id} width="1" height="1" patternUnits="userSpaceOnUse">
              <rect x="0.09" y="0.09" width="0.82" height="0.82" />
            </pattern>
          </defs>
          <path
            fill={`url(#${id})`}
            d={`M0 ${lead}H1V7H0ZM1 0H${cols - 1}V7H1ZM${cols - 1} 0H${cols}V${tail}H${cols - 1}Z`}
          />
        </svg>
        {placed.map(({ day, level, flip, x, y }) => (
          <button
            key={day.id}
            {...marks.mark(day.id)}
            className="dh-day"
            aria-label={describe(day.tip)}
            data-tone={day.tone ?? "peer"}
            data-flip={flip || undefined}
            data-active={marks.active === day.id || undefined}
            style={{ "--x": x, "--y": y, "--level": level } as CSSProperties}
          >
            <i />
            <span>
              {day.shape && <Glyph shape={day.shape} />}
              {day.name}
            </span>
          </button>
        ))}
        {active && (
          <div
            className="dh-year-tip"
            data-h={active.x > 60 ? "left" : "right"}
            style={{ "--x": active.x } as CSSProperties}
          >
            <Tip tip={active.day.tip} />
          </div>
        )}
      </div>
      <p aria-hidden className="dh-year-months">
        {months.map((month, i) => (
          <span
            key={month.name}
            data-minor={i % 3 !== 0 || undefined}
            style={{ "--at": month.at } as CSSProperties}
          >
            {month.name}
          </span>
        ))}
      </p>
    </div>
  );
}
