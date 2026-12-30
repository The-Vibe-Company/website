"use client";
import { useEffect, type CSSProperties } from "react";
import { Tip, useMarks } from "./kit/core";

export type Line = {
  id: string;
  name: string;
  group: string;
  figure: string;
  /** Height in percent of the tallest comparable figure. */
  h: number;
  top: boolean;
};

/** One line per verified figure of the dataset; a line opens its row. */
export function Spectrum({ label, lines }: { label: string; lines: Line[] }) {
  const marks = useMarks(
    lines.map((line) => line.id),
    (id) => {
      location.hash = id;
    },
  );
  const at = lines.findIndex((line) => line.id === marks.active);
  const active = lines[at];
  // The drawing above holds the same rows: the one in hand lights up there too.
  useEffect(() => {
    if (!marks.active) return;
    const same = document.querySelectorAll(
      `.dh-flag [data-row~="${marks.active}"]`,
    );
    same.forEach((mark) => mark.setAttribute("data-lit", ""));
    return () => same.forEach((mark) => mark.removeAttribute("data-lit"));
  }, [marks.active]);
  return (
    <div {...marks.group} role="group" aria-label={label}>
      <div className="dh-spectrum-lines">
        {lines.map((line) => (
          <button
            key={line.id}
            {...marks.mark(line.id)}
            aria-label={`${line.name}, ${line.group}: ${line.figure}`}
            data-top={line.top || undefined}
            data-active={line.id === marks.active || undefined}
          >
            <i style={{ "--h": line.h } as CSSProperties} />
          </button>
        ))}
      </div>
      {active && (
        <div
          style={{ "--x": (100 * (at + 0.5)) / lines.length } as CSSProperties}
        >
          <Tip
            tip={{
              title: active.name,
              group: active.group,
              rows: [],
              note: active.figure,
            }}
          />
        </div>
      )}
    </div>
  );
}
