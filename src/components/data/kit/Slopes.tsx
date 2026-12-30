"use client";
import { useState, type CSSProperties, type PointerEvent } from "react";
import { project, spread } from "@/lib/data-scale";
import {
  Glyph,
  ScaleSwitch,
  Tip,
  describe,
  useGlide,
  useMarks,
  type TipData,
} from "./core";
import type { Scale } from "./Rows";

export type Slope = {
  id: string;
  name: string;
  shape?: string;
  tone?: "focus" | "twin";
  /** One value per column, null when it is not published. */
  cells: ({ v: number; text: string } | null)[];
  tip: TipData;
};

/**
 * The same things at two or three moments, one line each. Names and values
 * stand at the ends of the lines and make room for each other, with a leader
 * back to their point.
 */
export function Slopes({
  fr,
  label,
  columns,
  lines,
  scales,
}: {
  fr: boolean;
  label: string;
  columns: string[];
  lines: Slope[];
  /** One scale, or the log one then the linear one. */
  scales: Pick<Scale, "domain">[];
}) {
  const [log, setLog] = useState(true);
  const { domain } = scales[log ? 0 : scales.length - 1];
  const last = columns.length - 1;
  const step = 100 / last;
  const ends = lines.filter((line) => line.cells[last]);
  const starts = lines.map((line) =>
    project(line.cells.find((c) => c)!.v, domain),
  );
  // Height of the plot, as the style sheet sets it from the number of lines.
  const height = Math.max(208, Math.min(448, lines.length * 49.6 + 80));
  const gap = (pixels: number) => (100 * pixels) / height;
  /** Few lines leave their names the room to wrap on a phone. */
  const roomy = lines.length < 5;
  const glide = useGlide([
    ...lines.flatMap((line) =>
      line.cells.map((cell) => (cell ? project(cell.v, domain) : 0)),
    ),
    ...spread(starts, gap(22)),
    // On a phone a value goes under its name.
    ...spread(starts, gap(roomy ? 54 : 38)),
    ...spread(
      ends.map((line) => project(line.cells[last]!.v, domain)),
      gap(20),
    ),
  ]);
  const n = lines.length;
  const y = (line: number, column: number) =>
    glide[line * columns.length + column];
  const left = (line: number) => glide[n * columns.length + line];
  const narrow = (line: number) => glide[n * (columns.length + 1) + line];
  const right = (id: string) =>
    glide[n * (columns.length + 2) + ends.findIndex((l) => l.id === id)];
  const order = lines
    .map((line, i) => ({ id: line.id, y: left(i) }))
    .sort((a, b) => b.y - a.y)
    .map((line) => line.id);
  const marks = useMarks(order);
  const at = lines.findIndex((line) => line.id === marks.active);

  function near(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * last;
    const from = Math.max(0, Math.min(last - 1, Math.floor(x)));
    const t = Math.max(0, Math.min(1, x - from));
    const h = 100 * (1 - (e.clientY - box.top) / box.height);
    let best: string | null = null;
    let reach = 9;
    lines.forEach((line, i) => {
      if (!line.cells[from] || !line.cells[from + 1]) return;
      const d = Math.abs(y(i, from) * (1 - t) + y(i, from + 1) * t - h);
      if (d < reach) {
        reach = d;
        best = line.id;
      }
    });
    return best;
  }

  return (
    <div className="dh-tool">
      {scales.length > 1 && (
        <div className="dh-tool-bar">
          <ScaleSwitch fr={fr} log={log} onChange={setLog} />
        </div>
      )}
      <div
        {...marks.group}
        role="group"
        aria-label={label}
        className="dh-slopes"
        data-roomy={roomy || undefined}
        style={{ "--n": lines.length } as CSSProperties}
      >
        <div className="dh-slopes-names">
          {lines.map((line, i) => (
            <button
              key={line.id}
              {...marks.mark(line.id)}
              aria-label={describe(line.tip)}
              data-tone={line.tone}
              data-active={i === at || undefined}
              style={{ "--y": left(i), "--m": narrow(i) } as CSSProperties}
            >
              {line.shape && <Glyph shape={line.shape} />}
              <span>{line.name}</span>
              <b>{line.cells.find((c) => c)!.text}</b>
            </button>
          ))}
        </div>
        <Leaders
          size="wide"
          links={lines.map((line, i) => [
            left(i),
            y(i, line.cells.findIndex((c) => c)),
          ])}
        />
        <Leaders
          size="narrow"
          links={lines.map((line, i) => [
            narrow(i),
            y(i, line.cells.findIndex((c) => c)),
          ])}
        />
        <div
          className="dh-slopes-plot"
          onPointerMove={(e) => {
            if (e.pointerType === "mouse") marks.setActive(near(e));
          }}
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse") marks.setActive(near(e));
          }}
        >
          {columns.map((column, i) => (
            <p
              key={column}
              data-edge={i === 0 ? "start" : i === last ? "end" : undefined}
              style={{ "--x": i * step } as CSSProperties}
            >
              {column}
            </p>
          ))}
          <svg
            aria-hidden
            className="dh-canvas"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            {lines.map((line, i) => (
              <polyline
                key={line.id}
                data-tone={line.tone}
                data-active={i === at || undefined}
                points={line.cells
                  .flatMap((cell, c) =>
                    cell ? [`${c * step},${(100 - y(i, c)).toFixed(3)}`] : [],
                  )
                  .join(" ")}
              />
            ))}
          </svg>
          {lines.map((line, i) =>
            line.cells.map(
              (cell, c) =>
                cell && (
                  <i
                    key={line.id + c}
                    aria-hidden
                    data-tone={line.tone}
                    data-active={i === at || undefined}
                    style={{ "--x": c * step, "--y": y(i, c) } as CSSProperties}
                  >
                    {c > 0 && c < last && (
                      <span
                        data-low={
                          lines.some((other) => (other.cells[c]?.v ?? 0) > cell.v) ||
                          undefined
                        }
                      >
                        {cell.text}
                      </span>
                    )}
                  </i>
                ),
            ),
          )}
          {at >= 0 && (
            <div
              className="dh-slopes-tip"
              data-v={y(at, 0) > 50 ? "below" : "above"}
              style={{ "--y": y(at, 0) } as CSSProperties}
            >
              <Tip tip={lines[at].tip} />
            </div>
          )}
        </div>
        <Leaders
          links={ends.map((line) => [
            y(lines.indexOf(line), last),
            right(line.id),
          ])}
        />
        <div aria-hidden className="dh-slopes-ends">
          {ends.map((line) => (
            <b
              key={line.id}
              data-tone={line.tone}
              data-active={line.id === marks.active || undefined}
              style={{ "--y": right(line.id) } as CSSProperties}
            >
              {line.cells[last]!.text}
            </b>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Thin links between a label that had to move and its point. */
function Leaders({
  links,
  size,
}: {
  links: [number, number][];
  /** Only shown on that width, when the two layouts differ. */
  size?: "wide" | "narrow";
}) {
  return (
    <svg
      aria-hidden
      className="dh-slopes-leads"
      data-wide={size === "wide" || undefined}
      data-narrow={size === "narrow" || undefined}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      {links.map(([a, b], i) => (
        <line
          key={i}
          x1={0}
          y1={(100 - a).toFixed(3)}
          x2={100}
          y2={(100 - b).toFixed(3)}
        />
      ))}
    </svg>
  );
}
