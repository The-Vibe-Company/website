"use client";
import { useEffect, type CSSProperties } from "react";
import type { ExplorerRow } from "@/lib/data-explorer";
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
export function Spectrum({
  label,
  rows: sent,
  lines,
}: {
  label: string;
  /**
   * The rows every table and chart of the page shares. A set travels on its own:
   * what comes after it points to a row in a few characters.
   */
  rows: Set<ExplorerRow>;
  /** One per row, in the same order. */
  lines: { h: number; top?: true }[];
}) {
  const rows = [...sent];
  const marks = useMarks(
    rows.map((row) => row.id),
    (id) => {
      location.hash = id;
    },
  );
  const at = rows.findIndex((row) => row.id === marks.active);
  const active = rows[at];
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
        {rows.map((row, i) => (
          <button
            key={row.id}
            {...marks.mark(row.id)}
            aria-label={`${row.model}, ${row.provider}: ${row.figure}`}
            data-top={lines[i].top}
            data-active={row.id === marks.active || undefined}
          >
            <i style={{ "--h": lines[i].h } as CSSProperties} />
          </button>
        ))}
      </div>
      {active && (
        <div
          style={{ "--x": (100 * (at + 0.5)) / rows.length } as CSSProperties}
        >
          <Tip
            tip={{
              title: active.model,
              group: active.provider,
              rows: [],
              note: active.figure,
            }}
          />
        </div>
      )}
    </div>
  );
}
