"use client";
import { useState, type CSSProperties } from "react";
import { compareNullable } from "@/lib/data-viz";
import { Glyph } from "./core";

export type MatrixRow = {
  id: string;
  name: string;
  group: string;
  shape?: string;
  cells: { value: number | null; text: string }[];
};

/**
 * A table read as a heatmap. Every column has its own scale and its own best
 * score; sorting on one column shows how much the others disagree.
 */
export function Matrix({
  fr,
  caption,
  name,
  columns,
  rows,
}: {
  fr: boolean;
  caption: string;
  name: string;
  columns: string[];
  rows: MatrixRow[];
}) {
  const [sort, setSort] = useState(0);
  const [desc, setDesc] = useState(true);
  const range = columns.map((_, i) => {
    const values = rows
      .map((row) => row.cells[i].value)
      .filter((v): v is number => v !== null);
    return [Math.min(...values), Math.max(...values)];
  });
  const sorted = [...rows].sort((a, b) =>
    compareNullable(a.cells[sort].value, b.cells[sort].value, desc),
  );
  return (
    <div className="dh-scroll" tabIndex={0} role="region" aria-label={caption}>
      <table className="dh-matrix">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{name}</th>
            {columns.map((column, i) => (
              <th
                key={column}
                scope="col"
                aria-sort={
                  sort === i ? (desc ? "descending" : "ascending") : undefined
                }
              >
                <button
                  type="button"
                  onClick={() => {
                    setSort(i);
                    setDesc(sort === i ? !desc : true);
                  }}
                >
                  {column}
                  <span aria-hidden>
                    {sort === i ? (desc ? "↓" : "↑") : "↕"}
                  </span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.id}>
              <th scope="row">
                <Glyph shape={row.shape} />
                <span>
                  {row.name}
                  <small>{row.group}</small>
                </span>
              </th>
              {row.cells.map(({ value, text }, i) => {
                const [min, max] = range[i];
                // Squared, so the leaders of a column stand out from the pack.
                const heat =
                  value === null ? 0 : ((value - min) / (max - min || 1)) ** 2;
                return (
                  <td
                    key={columns[i]}
                    data-best={value === max || undefined}
                    data-empty={value === null || undefined}
                    data-sorted={sort === i || undefined}
                    style={{ "--heat": heat.toFixed(3) } as CSSProperties}
                  >
                    {value === null ? (
                      <span
                        aria-label={fr ? "non mesuré" : "not measured"}
                        role="img"
                      >
                        ·
                      </span>
                    ) : (
                      text
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
