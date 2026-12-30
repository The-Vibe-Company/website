"use client";
import { useMemo, useState, type CSSProperties } from "react";
import { treemap } from "@/lib/data-scale";
import {
  Segments,
  Tip,
  describe,
  useGlide,
  useMarks,
  type TipData,
} from "./core";

export type Block = {
  id: string;
  name: string;
  sub?: string;
  tone?: "focus" | "twin";
  /** Weight and wording, one per period. */
  cells: { v: number; text: string }[];
  tip: TipData;
};

/** Shape the blocks are laid out for. */
const RATIO = 1.45;

/**
 * One whole cut into blocks, period after period. The whole grows with its
 * total, and every block glides to its new size.
 */
export function Blocks({
  label,
  periods,
  items,
}: {
  label: string;
  periods: { key: string; label: string; total: number; text: string }[];
  items: Block[];
}) {
  const [key, setKey] = useState(periods[0].key);
  const at = periods.findIndex((p) => p.key === key);
  const top = Math.max(...periods.map((p) => p.total));
  const layouts = useMemo(
    () =>
      periods.map((_, i) => {
        const tiles = treemap(
          items.map((item) => ({ id: item.id, value: item.cells[i].v })),
          RATIO,
        );
        return items.map((item) => tiles.find((tile) => tile.id === item.id)!);
      }),
    [items, periods],
  );
  const glide = useGlide([
    100 * Math.sqrt(periods[at].total / top),
    ...layouts[at].flatMap(({ x, y, w, h }) => [x, y, w, h]),
  ]);
  const marks = useMarks(items.map((item) => item.id));
  return (
    <div className="dh-tool">
      <div className="dh-tool-bar">
        <Segments
          label={label}
          options={periods}
          value={key}
          onChange={setKey}
        />
        <p className="dh-blocks-total">{periods[at].text}</p>
      </div>
      <div {...marks.group} role="group" aria-label={label} className="dh-blocks">
        <div className="dh-blocks-frame">
          <div
            aria-hidden
            className="dh-blocks-box"
            style={{ "--k": glide[0].toFixed(2) } as CSSProperties}
          >
            {items.map((item, i) => {
              const [x, y, w, h] = glide.slice(1 + 4 * i, 5 + 4 * i);
              return (
                <i
                  key={item.id}
                  data-tone={item.tone ?? "peer"}
                  data-active={marks.active === item.id || undefined}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") marks.setActive(item.id);
                  }}
                  onPointerDown={() => marks.setActive(item.id)}
                  style={
                    {
                      "--x": x.toFixed(2),
                      "--y": y.toFixed(2),
                      "--w": w.toFixed(2),
                      "--h": h.toFixed(2),
                    } as CSSProperties
                  }
                >
                  {w > 18 && h > 14 && (
                    <span>
                      {item.name}
                      <b>{item.cells[at].text}</b>
                    </span>
                  )}
                </i>
              );
            })}
          </div>
        </div>
        <ul>
          {items.map((item) => (
            <li
              key={item.id}
              data-tone={item.tone ?? "peer"}
              data-active={marks.active === item.id || undefined}
            >
              <button {...marks.mark(item.id)} aria-label={describe(item.tip)}>
                <span>
                  {item.name}
                  {item.sub && <small>{item.sub}</small>}
                </span>
                <b>{item.cells[at].text}</b>
              </button>
              {marks.active === item.id && <Tip tip={item.tip} />}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
